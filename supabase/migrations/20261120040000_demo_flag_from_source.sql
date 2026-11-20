-- Datasets uploaded with the "Demonstration data" source are flagged is_demo (dataset + rows),
-- so demo files can never appear on the public map as verified data.
create or replace function public.create_dataset(
  p_name text,
  p_data_source_id uuid,
  p_file_format text,
  p_original_file_path text,
  p_features jsonb,
  p_revision_of uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_area extensions.geometry;
  v_feature jsonb;
  v_props jsonb;
  v_i int;
  v_geom extensions.geometry;
  v_brgy_id uuid;
  v_brgy_geom extensions.geometry;
  v_date date;
  v_count int := 0;
  v_demo boolean;
begin
  if not public.is_portal_user() then
    raise exception 'Only the Municipal Agriculturist or an administrator can upload data.'
      using errcode = 'insufficient_privilege';
  end if;
  if p_features is null or jsonb_typeof(p_features -> 'features') is distinct from 'array'
     or jsonb_array_length(p_features -> 'features') = 0 then
    raise exception 'The file contains no features.' using errcode = '22023';
  end if;
  if p_revision_of is not null
     and not exists (select 1 from public.datasets where id = p_revision_of and status = 'APPROVED') then
    raise exception 'Only an approved dataset can be revised.' using errcode = '22023';
  end if;

  v_demo := exists (select 1 from public.data_sources where id = p_data_source_id and type = 'demo');
  select geom into v_area from public.study_areas where name = 'Guindulman';

  insert into public.datasets (name, data_source_id, file_format, original_file_path, status, revision_of, uploaded_by, is_demo)
  values (p_name, p_data_source_id, p_file_format, p_original_file_path, 'DRAFT', p_revision_of, auth.uid(), v_demo)
  returning id into v_id;

  for v_feature, v_i in
    select f, ord::int from jsonb_array_elements(p_features -> 'features') with ordinality as t(f, ord)
  loop
    v_props := coalesce(v_feature -> 'properties', '{}'::jsonb);

    begin
      v_geom := extensions.ST_Multi(extensions.ST_SetSRID(extensions.ST_GeomFromGeoJSON(v_feature ->> 'geometry'), 4326));
    exception when others then
      raise exception 'Feature %: geometry could not be read.', v_i using errcode = '22023';
    end;
    if extensions.GeometryType(v_geom) <> 'MULTIPOLYGON' then
      raise exception 'Feature %: geometry must be a polygon.', v_i using errcode = '22023';
    end if;
    if not extensions.ST_IsValid(v_geom) then
      raise exception 'Feature %: polygon is invalid (%).', v_i, extensions.ST_IsValidReason(v_geom) using errcode = '22023';
    end if;
    if not extensions.ST_Within(v_geom, v_area) then
      raise exception 'Feature %: polygon is outside the Guindulman boundary.', v_i using errcode = '22023';
    end if;

    select id, geom into v_brgy_id, v_brgy_geom from public.barangays where psgc_code = v_props ->> 'barangay_psgc';
    if v_brgy_id is null then
      raise exception 'Feature %: unknown barangay code "%".', v_i, coalesce(v_props ->> 'barangay_psgc', '') using errcode = '22023';
    end if;
    if not extensions.ST_Intersects(v_geom, v_brgy_geom) then
      raise exception 'Feature %: polygon does not lie in the stated barangay.', v_i using errcode = '22023';
    end if;

    begin
      v_date := (v_props ->> 'date_collected')::date;
    exception when others then
      raise exception 'Feature %: invalid date_collected (use YYYY-MM-DD).', v_i using errcode = '22023';
    end;
    if v_date is null then
      raise exception 'Feature %: missing date_collected.', v_i using errcode = '22023';
    end if;

    insert into public.plantation_areas
      (plantation_code, dataset_id, barangay_id, area_ha, geom, date_collected, status, is_demo, remarks, attributes, created_by, updated_by)
    values (
      coalesce(nullif(trim(v_props ->> 'plantation_code'), ''), 'P-' || lpad(v_i::text, 3, '0')),
      v_id,
      v_brgy_id,
      greatest(round((extensions.ST_Area(v_geom::extensions.geography) / 10000)::numeric, 2), 0.01),
      v_geom,
      v_date,
      'DRAFT',
      v_demo,
      v_props ->> 'remarks',
      v_props - array['plantation_code', 'barangay_psgc', 'barangay', 'date_collected', 'remarks', 'area_ha'],
      auth.uid(),
      auth.uid()
    );
    v_count := v_count + 1;
  end loop;

  perform public.log_activity('dataset.created', 'dataset', v_id, jsonb_build_object('features', v_count, 'name', p_name, 'is_demo', v_demo));
  return v_id;
end;
$$;
