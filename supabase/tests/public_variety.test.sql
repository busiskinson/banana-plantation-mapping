-- pgTAP: the public map feed returns each record's banana variety (from attributes), blank → null,
-- and still never exposes the attributes column. Leaves no changes: everything rolls back.
-- Throwaway user: 22222222-… (admin), never a real account.
begin;

create temp table tap (n serial primary key, line text);
select plan(6);

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
values ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin@test.invalid', '{"full_name":"Test Admin"}');
update public.profiles set role = 'admin' where id = '22222222-2222-2222-2222-222222222222';

insert into tap (line) select has_column('public', 'public_plantations', 'variety', 'public feed has a variety column');
insert into tap (line) select hasnt_column('public', 'public_plantations', 'attributes', 'public feed still has no attributes column');

-- Three approved, real (non-demo) areas in Mayuga: variety set, missing, and blank.
do $$
declare v uuid;
begin
  perform set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  execute 'set local role authenticated';
  v := public.create_and_submit_dataset('Test variety', (select id from public.data_sources where type = 'field_gps'), 'geojson', null,
    '{"type":"FeatureCollection","features":[
      {"type":"Feature","properties":{"plantation_code":"T-VAR-1","barangay_psgc":"PH0701223017","date_collected":"2026-03-01","variety":"Lakatan"},"geometry":{"type":"Polygon","coordinates":[[[124.4300,9.7850],[124.4310,9.7850],[124.4310,9.7860],[124.4300,9.7860],[124.4300,9.7850]]]}},
      {"type":"Feature","properties":{"plantation_code":"T-VAR-2","barangay_psgc":"PH0701223017","date_collected":"2026-03-01"},"geometry":{"type":"Polygon","coordinates":[[[124.4320,9.7850],[124.4330,9.7850],[124.4330,9.7860],[124.4320,9.7860],[124.4320,9.7850]]]}},
      {"type":"Feature","properties":{"plantation_code":"T-VAR-3","barangay_psgc":"PH0701223017","date_collected":"2026-03-01","variety":""},"geometry":{"type":"Polygon","coordinates":[[[124.4340,9.7850],[124.4350,9.7850],[124.4350,9.7860],[124.4340,9.7860],[124.4340,9.7850]]]}}
    ]}'::jsonb);
  perform public.review_dataset(v, 'APPROVED', null);
  execute 'reset role';
end $$;

-- Read the feed as the public (anon) would.
do $$
declare v1 text; v2 text; v3 text; found2 boolean;
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
  select variety into v1 from public.public_plantations where plantation_code = 'T-VAR-1';
  select variety, true into v2, found2 from public.public_plantations where plantation_code = 'T-VAR-2';
  select variety into v3 from public.public_plantations where plantation_code = 'T-VAR-3';
  execute 'reset role';
  insert into tap (line) values (is(v1, 'Lakatan', 'a saved variety is returned'));
  insert into tap (line) values (ok(found2 and v2 is null, 'a missing variety is null (map shows grey)'));
  insert into tap (line) values (ok(v3 is null, 'a blank variety is null, not empty text'));
end $$;

insert into tap (line) select ok(
  has_function_privilege('anon', 'public.get_public_plantations()', 'execute')
  and not exists (select 1 from information_schema.routine_privileges where routine_name = 'get_public_plantations' and grantee = 'PUBLIC'),
  'feed function is executable by anon but not granted to PUBLIC');

insert into tap (line) select * from finish();
select line from tap order by n;

rollback;
