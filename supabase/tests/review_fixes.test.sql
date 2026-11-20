-- pgTAP: final-review fixes — no direct dataset edits; create_and_submit is one transaction. Rolls back.
begin;
create temp table r (line text);
select plan(8);
insert into r select ok(not has_column_privilege('authenticated','public.datasets','data_source_id','update'), 'clients cannot edit datasets.data_source_id (would desync is_demo)');
insert into r select ok(not has_column_privilege('authenticated','public.plantation_areas','barangay_id','update'), 'clients cannot edit plantation_areas.barangay_id (would skip the barangay check)');
insert into r select ok(not has_column_privilege('authenticated','public.plantation_areas','updated_by','update'), 'clients cannot forge plantation_areas.updated_by');
insert into r select ok(has_column_privilege('authenticated','public.profiles','full_name','update'), 'users can still edit their own name');
insert into r select has_function('public','create_and_submit_dataset', array['text','uuid','text','text','jsonb','uuid'], 'create_and_submit_dataset exists');
insert into auth.users (id, instance_id, aud, role, email) values
 ('11111111-1111-1111-1111-111111111111','00000000-0000-0000-0000-000000000000','authenticated','authenticated','agri@test.invalid'),
 ('33333333-3333-3333-3333-333333333333','00000000-0000-0000-0000-000000000000','authenticated','authenticated','norole@test.invalid');
update public.profiles set role='agriculturist' where id='11111111-1111-1111-1111-111111111111';
do $$
declare v uuid; st text; before_n int; after_n int; bad_raised boolean := false; norole_raised boolean := false;
  good jsonb := '{"type":"FeatureCollection","features":[{"type":"Feature","properties":{"barangay_psgc":"PH0701223017","date_collected":"2026-03-01"},"geometry":{"type":"Polygon","coordinates":[[[124.4300,9.7850],[124.4310,9.7850],[124.4310,9.7860],[124.4300,9.7860],[124.4300,9.7850]]]}}]}';
  bad jsonb := '{"type":"FeatureCollection","features":[{"type":"Feature","properties":{"barangay_psgc":"PH0701223017","date_collected":"2026-03-01"},"geometry":{"type":"Polygon","coordinates":[[[124.6000,9.7000],[124.6010,9.7000],[124.6010,9.7010],[124.6000,9.7010],[124.6000,9.7000]]]}}]}';
begin
  perform set_config('request.jwt.claims','{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',true);
  execute 'set local role authenticated';
  v := public.create_and_submit_dataset('one step', null, 'geojson', null, good);
  select status into st from public.datasets where id = v;
  select count(*) into before_n from public.datasets;
  begin
    perform public.create_and_submit_dataset('bad', null, 'geojson', null, bad);
  exception when others then bad_raised := true;
  end;
  select count(*) into after_n from public.datasets;
  execute 'reset role';
  perform set_config('request.jwt.claims','{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}',true);
  execute 'set local role authenticated';
  begin
    perform public.create_and_submit_dataset('nope', null, 'geojson', null, good);
  exception when insufficient_privilege then norole_raised := true;
  end;
  execute 'reset role';
  insert into r values (ok(st = 'PENDING', 'create_and_submit_dataset leaves the dataset PENDING in one call'));
  insert into r values (ok(bad_raised and before_n = after_n, 'a failing upload leaves no dataset behind'));
  insert into r values (ok(norole_raised, 'a role-less user cannot use it'));
end $$;
insert into r select * from finish();
select line from r;
rollback;
