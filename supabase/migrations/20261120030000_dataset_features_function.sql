-- Portal read of one dataset's polygons as GeoJSON. SECURITY INVOKER: RLS applies (portal users only).
create or replace function public.get_dataset_features(p_id uuid)
returns table (
  id uuid,
  plantation_code text,
  barangay text,
  barangay_psgc text,
  area_ha numeric,
  date_collected date,
  status text,
  is_demo boolean,
  remarks text,
  geojson jsonb
)
language sql
stable
security invoker
set search_path = ''
as $$
  select p.id, p.plantation_code, b.name, b.psgc_code, p.area_ha, p.date_collected, p.status, p.is_demo, p.remarks,
         extensions.ST_AsGeoJSON(p.geom)::jsonb
  from public.plantation_areas p
  join public.barangays b on b.id = p.barangay_id
  where p.dataset_id = p_id
  order by p.plantation_code
$$;
revoke execute on function public.get_dataset_features(uuid) from public, anon;
grant execute on function public.get_dataset_features(uuid) to authenticated;
