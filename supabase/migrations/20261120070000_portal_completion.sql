-- Plan 2b: user administration, forced password change, plantation editing, activity, submissions.
-- Also re-creates create_dataset with two safety checks (missing boundary, second open revision).

alter table public.profiles add column must_change_password boolean not null default false;

-- ── Users (admin) ──
create or replace function public.list_users()
returns table (id uuid, email text, full_name text, role text, active boolean,
               must_change_password boolean, created_at timestamptz, last_sign_in_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if public.app_role() is distinct from 'admin' then
    raise exception 'Only an administrator can list accounts.' using errcode = 'insufficient_privilege';
  end if;
  return query
    select p.id, u.email::text, p.full_name, p.role, p.active, p.must_change_password, p.created_at, u.last_sign_in_at
    from public.profiles p
    join auth.users u on u.id = p.id
    order by p.created_at;
end;
$$;

create or replace function public.set_user_active(p_user uuid, p_active boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.app_role() is distinct from 'admin' then
    raise exception 'Only an administrator can activate or deactivate accounts.' using errcode = 'insufficient_privilege';
  end if;
  if p_user = auth.uid() then
    raise exception 'You cannot deactivate your own account.' using errcode = '22023';
  end if;
  update public.profiles set active = p_active where id = p_user;
  if not found then
    raise exception 'User not found.' using errcode = 'no_data_found';
  end if;
  perform public.log_activity(case when p_active then 'user.activated' else 'user.deactivated' end, 'profile', p_user, null);
end;
$$;

create or replace function public.clear_password_change_flag()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in.' using errcode = 'insufficient_privilege';
  end if;
  update public.profiles set must_change_password = false where id = auth.uid();
  perform public.log_activity('user.password_changed', 'profile', auth.uid(), null);
end;
$$;

-- ── Editing rejected/draft records ──
create or replace function public.update_plantation(p_id uuid, p_plantation_code text, p_date_collected date, p_remarks text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare v_status text; v_creator uuid;
begin
  if not public.is_portal_user() then
    raise exception 'Only portal users can edit records.' using errcode = 'insufficient_privilege';
  end if;
  select d.status, p.created_by into v_status, v_creator
    from public.plantation_areas p join public.datasets d on d.id = p.dataset_id
   where p.id = p_id;
  if not found then
    raise exception 'Record not found.' using errcode = 'no_data_found';
  end if;
  if v_status not in ('DRAFT', 'REJECTED') then
    raise exception 'Only draft or rejected records can be edited (this one is %).', v_status using errcode = '22023';
  end if;
  if v_creator is distinct from auth.uid() and public.app_role() is distinct from 'admin' then
    raise exception 'Only the uploader or an administrator can edit this record.' using errcode = 'insufficient_privilege';
  end if;
  if coalesce(trim(p_plantation_code), '') = '' then
    raise exception 'Plantation code is required.' using errcode = '22023';
  end if;
  if p_date_collected is null then
    raise exception 'Date collected is required.' using errcode = '22023';
  end if;
  update public.plantation_areas
     set plantation_code = trim(p_plantation_code),
         date_collected = p_date_collected,
         remarks = nullif(trim(coalesce(p_remarks, '')), ''),
         updated_by = auth.uid()
   where id = p_id;
  perform public.log_activity('plantation.updated', 'plantation', p_id, jsonb_build_object('plantation_code', trim(p_plantation_code)));
end;
$$;

-- ── Activity history (with actor names) ──
create or replace function public.get_activity(p_limit int default 50, p_offset int default 0, p_action text default null)
returns table (id bigint, created_at timestamptz, action text, entity_type text, entity_id uuid, details jsonb, actor_name text)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not public.is_portal_user() then
    raise exception 'Only portal users can view the activity history.' using errcode = 'insufficient_privilege';
  end if;
  return query
    select a.id, a.created_at, a.action, a.entity_type, a.entity_id, a.details, coalesce(p.full_name, 'System')
    from public.activity_logs a
    left join public.profiles p on p.id = a.actor
    where p_action is null or a.action = p_action
    order by a.created_at desc, a.id desc
    limit least(greatest(coalesce(p_limit, 50), 1), 200)
    offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

-- ── My draft/rejected submissions ──
create or replace function public.list_my_submissions()
returns table (id uuid, name text, status text, review_reason text, reviewed_at timestamptz, feature_count int, is_demo boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not public.is_portal_user() then
    raise exception 'Only portal users can view submissions.' using errcode = 'insufficient_privilege';
  end if;
  return query
    select d.id, d.name, d.status, d.review_reason, d.reviewed_at, count(p.id)::int, d.is_demo
    from public.datasets d
    left join public.plantation_areas p on p.dataset_id = d.id
    where d.uploaded_by = auth.uid() and d.status in ('DRAFT', 'REJECTED')
    group by d.id
    order by d.updated_at desc;
end;
$$;

-- ── create_dataset with the two extra safety checks ──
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
  if p_revision_of is not null
     and exists (select 1 from public.datasets where revision_of = p_revision_of and status not in ('REJECTED', 'ARCHIVED')) then
    raise exception 'This dataset already has an open revision.' using errcode = '22023';
  end if;

  v_demo := exists (select 1 from public.data_sources where id = p_data_source_id and type = 'demo');
  select geom into v_area from public.study_areas where name = 'Guindulman';
  if v_area is null then
    raise exception 'Study area boundary is missing.' using errcode = 'P0001';
  end if;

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

-- ── Privileges ──
revoke execute on function public.list_users() from public, anon;
revoke execute on function public.set_user_active(uuid, boolean) from public, anon;
revoke execute on function public.clear_password_change_flag() from public, anon;
revoke execute on function public.update_plantation(uuid, text, date, text) from public, anon;
revoke execute on function public.get_activity(int, int, text) from public, anon;
revoke execute on function public.list_my_submissions() from public, anon;
grant execute on function public.list_users() to authenticated;
grant execute on function public.set_user_active(uuid, boolean) to authenticated;
grant execute on function public.clear_password_change_flag() to authenticated;
grant execute on function public.update_plantation(uuid, text, date, text) to authenticated;
grant execute on function public.get_activity(int, int, text) to authenticated;
grant execute on function public.list_my_submissions() to authenticated;
