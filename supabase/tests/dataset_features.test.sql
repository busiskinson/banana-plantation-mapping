-- pgTAP: get_dataset_features returns GeoJSON for portal users and nothing for role-less users. Rolls back.
begin;
create temp table r (line text);
select plan(3);
insert into r select has_function('public', 'get_dataset_features', array['uuid'], 'get_dataset_features(uuid) exists');
insert into auth.users (id, instance_id, aud, role, email) values
 ('11111111-1111-1111-1111-111111111111','00000000-0000-0000-0000-000000000000','authenticated','authenticated','agri@test.invalid'),
 ('33333333-3333-3333-3333-333333333333','00000000-0000-0000-0000-000000000000','authenticated','authenticated','norole@test.invalid');
update public.profiles set role='agriculturist' where id='11111111-1111-1111-1111-111111111111';
do $$
declare v uuid; n_agri int; n_norole int; g text;
begin
  perform set_config('request.jwt.claims','{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',true);
  execute 'set local role authenticated';
  v := public.create_dataset('t', null, 'geojson', null, '{"type":"FeatureCollection","features":[{"type":"Feature","properties":{"barangay_psgc":"PH0701223017","date_collected":"2026-03-01"},"geometry":{"type":"Polygon","coordinates":[[[124.4300,9.7850],[124.4310,9.7850],[124.4310,9.7860],[124.4300,9.7860],[124.4300,9.7850]]]}}]}'::jsonb);
  select count(*), max(geojson->>'type') into n_agri, g from public.get_dataset_features(v);
  execute 'reset role';
  perform set_config('request.jwt.claims','{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}',true);
  execute 'set local role authenticated';
  select count(*) into n_norole from public.get_dataset_features(v);
  execute 'reset role';
  insert into r values (ok(n_agri = 1 and g = 'MultiPolygon', 'portal user gets the dataset polygons as GeoJSON'));
  insert into r values (ok(n_norole = 0, 'role-less user gets nothing (RLS applies)'));
end $$;
insert into r select * from finish();
select line from r;
rollback;
