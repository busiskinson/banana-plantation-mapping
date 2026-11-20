-- pgTAP: uploads with the "Demonstration data" source are flagged demo. Rolls back.
begin;
create temp table r (line text);
select plan(2);
insert into auth.users (id, instance_id, aud, role, email) values ('11111111-1111-1111-1111-111111111111','00000000-0000-0000-0000-000000000000','authenticated','authenticated','agri@test.invalid');
update public.profiles set role='agriculturist' where id='11111111-1111-1111-1111-111111111111';
do $$
declare demo uuid; real uuid;
  fc jsonb := '{"type":"FeatureCollection","features":[{"type":"Feature","properties":{"barangay_psgc":"PH0701223017","date_collected":"2026-03-01"},"geometry":{"type":"Polygon","coordinates":[[[124.4300,9.7850],[124.4310,9.7850],[124.4310,9.7860],[124.4300,9.7860],[124.4300,9.7850]]]}}]}';
begin
  perform set_config('request.jwt.claims','{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',true);
  execute 'set local role authenticated';
  demo := public.create_dataset('demo', (select id from public.data_sources where type='demo'), 'geojson', null, fc);
  real := public.create_dataset('real', (select id from public.data_sources where type='field_gps'), 'geojson', null, fc);
  execute 'reset role';
  insert into r values (ok((select d.is_demo and bool_and(p.is_demo) from public.datasets d join public.plantation_areas p on p.dataset_id=d.id where d.id=demo group by d.is_demo), 'a dataset from the Demonstration data source is flagged demo (dataset and rows)'));
  insert into r values (ok((select not d.is_demo and not bool_or(p.is_demo) from public.datasets d join public.plantation_areas p on p.dataset_id=d.id where d.id=real group by d.is_demo), 'other sources are not flagged demo'));
end $$;
insert into r select * from finish();
select line from r;
rollback;
