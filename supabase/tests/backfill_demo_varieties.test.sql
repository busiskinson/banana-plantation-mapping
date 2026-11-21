-- pgTAP: demo records in the database get their banana variety from the demo files (by code);
-- real records and demo records that already have a variety are left alone. Rolls back.
begin;

create temp table tap (n serial primary key, line text);
select plan(4);

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
values ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin@test.invalid', '{"full_name":"Test Admin"}');
update public.profiles set role = 'admin' where id = '22222222-2222-2222-2222-222222222222';

-- A demo dataset with DEMO-U02 (blank) and DEMO-B01 (already Lakatan), and a REAL dataset whose
-- area is also coded DEMO-U03 with no variety (must stay untouched).
do $$
declare demo_ds uuid; real_ds uuid;
begin
  perform set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  execute 'set local role authenticated';
  demo_ds := public.create_dataset('Test demo varieties', (select id from public.data_sources where type = 'demo'), 'geojson', null,
    '{"type":"FeatureCollection","features":[
      {"type":"Feature","properties":{"plantation_code":"DEMO-U02","barangay_psgc":"PH0701223017","date_collected":"2026-03-01","remarks":"DEMO test"},"geometry":{"type":"Polygon","coordinates":[[[124.4300,9.7850],[124.4310,9.7850],[124.4310,9.7860],[124.4300,9.7860],[124.4300,9.7850]]]}},
      {"type":"Feature","properties":{"plantation_code":"DEMO-B01","barangay_psgc":"PH0701223017","date_collected":"2026-03-01","variety":"Lakatan","remarks":"DEMO test"},"geometry":{"type":"Polygon","coordinates":[[[124.4320,9.7850],[124.4330,9.7850],[124.4330,9.7860],[124.4320,9.7860],[124.4320,9.7850]]]}}
    ]}'::jsonb);
  real_ds := public.create_dataset('Test real coded like demo', (select id from public.data_sources where type = 'field_gps'), 'geojson', null,
    '{"type":"FeatureCollection","features":[
      {"type":"Feature","properties":{"plantation_code":"DEMO-U03","barangay_psgc":"PH0701223017","date_collected":"2026-03-01"},"geometry":{"type":"Polygon","coordinates":[[[124.4340,9.7850],[124.4350,9.7850],[124.4350,9.7860],[124.4340,9.7860],[124.4340,9.7850]]]}}
    ]}'::jsonb);
  execute 'reset role';
end $$;

-- The backfill statement (same as the migration).
update public.plantation_areas p
   set attributes = coalesce(p.attributes, '{}'::jsonb) || jsonb_build_object('variety', m.variety)
  from (values
    ('DEMO-U01', 'Lakatan'), ('DEMO-U02', 'Saba (Cardaba)'), ('DEMO-U03', 'Latundan'),
    ('DEMO-B01', 'Cavendish'), ('DEMO-B02', 'Lakatan'), ('DEMO-B03', 'Saba (Cardaba)'), ('DEMO-B04', 'Latundan')
  ) as m(code, variety), public.datasets d
 where d.id = p.dataset_id
   and d.is_demo
   and p.plantation_code = m.code
   and coalesce(btrim(p.attributes->>'variety'), '') = '';

insert into tap (line) select is(
  (select p.attributes->>'variety' from public.plantation_areas p join public.datasets d on d.id = p.dataset_id
    where d.name = 'Test demo varieties' and p.plantation_code = 'DEMO-U02'),
  'Saba (Cardaba)', 'a demo record with no variety gets the one from the demo files');
insert into tap (line) select is(
  (select p.attributes->>'variety' from public.plantation_areas p join public.datasets d on d.id = p.dataset_id
    where d.name = 'Test demo varieties' and p.plantation_code = 'DEMO-B01'),
  'Lakatan', 'a demo record that already has a variety keeps it');
insert into tap (line) select ok(
  (select coalesce(p.attributes->>'variety', '') = '' from public.plantation_areas p join public.datasets d on d.id = p.dataset_id
    where d.name = 'Test real coded like demo'),
  'a real (non-demo) record is never changed, even with a demo-like code');
insert into tap (line) select ok(
  not exists (select 1 from public.plantation_areas p join public.datasets d on d.id = p.dataset_id
               where d.is_demo and p.plantation_code in ('DEMO-U01','DEMO-U02','DEMO-U03','DEMO-B01','DEMO-B02','DEMO-B03','DEMO-B04')
                 and coalesce(btrim(p.attributes->>'variety'), '') = ''),
  'no demo record with a known demo code is left without a variety');

insert into tap (line) select * from finish();
select line from tap order by n;

rollback;
