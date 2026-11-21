-- The public map feed also returns each record's banana variety. It is already saved in
-- plantation_areas.attributes (from drawn or uploaded fields). Blank → null so the map shows
-- "Not recorded". The feed still never exposes the attributes column itself.
-- Adding a returned column changes the function's type, so the view and function are recreated.
drop view if exists public.public_plantations;
drop function if exists public.get_public_plantations();

create function public.get_public_plantations()
returns table (
  id uuid, plantation_code text, barangay text, barangay_psgc text, area_ha numeric,
  date_collected date, status text, is_demo boolean, source text, geojson jsonb, variety text
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.plantation_code, b.name, b.psgc_code, p.area_ha, p.date_collected, p.status,
         p.is_demo, s.name, extensions.ST_AsGeoJSON(p.geom)::jsonb,
         nullif(btrim(p.attributes->>'variety'), '')
  from public.plantation_areas p
  join public.datasets d on d.id = p.dataset_id
  join public.barangays b on b.id = p.barangay_id
  left join public.data_sources s on s.id = d.data_source_id
  where d.status = 'APPROVED' and d.is_published and p.status = 'APPROVED'
    and (not p.is_demo
         or coalesce((select value = 'true'::jsonb from public.app_settings where key = 'show_demo_data'), false))
$$;

revoke execute on function public.get_public_plantations() from public;
grant execute on function public.get_public_plantations() to anon, authenticated;

create view public.public_plantations with (security_invoker = true) as
  select * from public.get_public_plantations();
grant select on public.public_plantations to anon, authenticated;
