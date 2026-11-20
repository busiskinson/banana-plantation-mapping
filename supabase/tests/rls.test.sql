-- pgTAP permission tests (spec §6.3, Plan 2a Task 2). Leaves no changes: everything rolls back.
-- Public-view counts are scoped to this test's own 'T-…' records, so real data in the database
-- doesn't affect the result.
-- Each check runs in a DO block: impersonate a user (SET LOCAL ROLE + request.jwt.claims),
-- act, RESET ROLE, then record a pgTAP line in the temp table `tap` as postgres.
-- Throwaway users (never real accounts):
--   agri   11111111-1111-1111-1111-111111111111  role agriculturist
--   admin  22222222-2222-2222-2222-222222222222  role admin
--   norole 33333333-3333-3333-3333-333333333333  role NULL
begin;

create temp table tap (n serial primary key, line text);
create temp table ids (k text primary key, val uuid);
select plan(19);

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
values
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'agri@test.invalid', '{"full_name":"Test Agri"}'),
  ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin@test.invalid', '{"full_name":"Test Admin"}'),
  ('33333333-3333-3333-3333-333333333333', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'norole@test.invalid', '{"full_name":"Test NoRole"}');
update public.profiles set role = 'agriculturist' where id = '11111111-1111-1111-1111-111111111111';
update public.profiles set role = 'admin' where id = '22222222-2222-2222-2222-222222222222';

-- Feature helpers: a ~100 m square inside Mayuga, and one in the sea outside Guindulman.
create temp table fx (k text primary key, val jsonb);
insert into fx values
  ('valid', '{"type":"FeatureCollection","features":[{"type":"Feature","properties":{"plantation_code":"T-001","barangay_psgc":"PH0701223017","date_collected":"2026-03-01","variety":"Lakatan"},"geometry":{"type":"Polygon","coordinates":[[[124.4300,9.7850],[124.4310,9.7850],[124.4310,9.7860],[124.4300,9.7860],[124.4300,9.7850]]]}}]}'),
  ('mixed', '{"type":"FeatureCollection","features":[{"type":"Feature","properties":{"plantation_code":"M-001","barangay_psgc":"PH0701223017","date_collected":"2026-03-01"},"geometry":{"type":"Polygon","coordinates":[[[124.4300,9.7850],[124.4310,9.7850],[124.4310,9.7860],[124.4300,9.7860],[124.4300,9.7850]]]}},{"type":"Feature","properties":{"plantation_code":"M-002","barangay_psgc":"PH0701223017","date_collected":"2026-03-01"},"geometry":{"type":"Polygon","coordinates":[[[124.6000,9.7000],[124.6010,9.7000],[124.6010,9.7010],[124.6000,9.7010],[124.6000,9.7000]]]}}]}');
grant select on fx to authenticated, anon;
grant select on ids to authenticated, anon;

-- 1–2: agri creates a DRAFT dataset; anon sees neither it nor its rows.
do $$
declare v uuid; n int; m int;
begin
  perform set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  execute 'set local role authenticated';
  v := public.create_dataset('Test draft', (select id from public.data_sources where type = 'field_gps'), 'geojson', null, (select val from fx where k = 'valid'));
  execute 'reset role';
  insert into ids values ('draft', v);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
  select count(*) into n from public.datasets;
  select count(*) into m from public.public_plantations where plantation_code like 'T-%';
  execute 'reset role';
  insert into tap (line) values (ok(n = 0, 'anon cannot read datasets'));
  insert into tap (line) values (ok(m = 0, 'anon sees no unapproved plantations'));
end $$;

-- 3–4: a signed-in user without a role gets nothing.
do $$
declare raised boolean := false; n int;
begin
  perform set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
  execute 'set local role authenticated';
  begin
    perform public.create_dataset('Nope', null, 'geojson', null, (select val from fx where k = 'valid'));
  exception when insufficient_privilege then raised := true;
  end;
  select count(*) into n from public.datasets;
  execute 'reset role';
  insert into tap (line) values (ok(raised, 'role-less user cannot create datasets'));
  insert into tap (line) values (ok(n = 0, 'role-less user cannot read datasets'));
end $$;

-- 5: nobody can promote themselves.
do $$
declare raised boolean := false;
begin
  perform set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  execute 'set local role authenticated';
  begin
    update public.profiles set role = 'admin' where id = auth.uid();
  exception when insufficient_privilege then raised := true;
  end;
  execute 'reset role';
  insert into tap (line) values (ok(raised, 'a user cannot change their own role'));
end $$;

-- 6: the draft has one plantation row with computed area and DRAFT status; extra props kept in attributes.
insert into tap (line) select ok(
  (select count(*) = 1 and bool_and(area_ha > 0) and bool_and(status = 'DRAFT') and bool_and(attributes ->> 'variety' = 'Lakatan')
     from public.plantation_areas where dataset_id = (select val from ids where k = 'draft')),
  'create_dataset stores the feature with computed area, DRAFT status and extra attributes');

-- 7–9: submit → blank rejection refused → self-approval recorded and published.
do $$
declare v uuid := (select val from ids where k = 'draft'); st text; raised boolean := false;
begin
  perform set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  execute 'set local role authenticated';
  perform public.submit_dataset(v);
  select status into st from public.datasets where id = v;
  begin
    perform public.review_dataset(v, 'REJECTED', '   ');
  exception when others then raised := (sqlerrm like '%Rejection needs a reason%');
  end;
  perform public.review_dataset(v, 'APPROVED', null);
  execute 'reset role';
  insert into tap (line) values (ok(st = 'PENDING', 'submit_dataset moves DRAFT to PENDING'));
  insert into tap (line) values (ok(raised, 'rejecting with a blank reason is refused'));
  insert into tap (line) values (ok(
    (select d.status = 'APPROVED' and d.is_published and h.self_review
       from public.datasets d join public.approval_history h on h.dataset_id = d.id where d.id = v),
    'self-approval is allowed, publishes, and is recorded as self_review'));
end $$;

-- 10: anon now sees the approved row.
do $$
declare n int;
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
  select count(*) into n from public.public_plantations where plantation_code like 'T-%';
  execute 'reset role';
  insert into tap (line) values (ok(n = 1, 'anon sees approved, published plantations'));
end $$;

-- 11: the public view never exposes attributes.
insert into tap (line) select hasnt_column('public', 'public_plantations', 'attributes', 'public view has no attributes column');

-- 12: all-or-nothing — one bad feature means nothing is saved.
do $$
declare raised boolean := false; before_n int; after_n int;
begin
  select count(*) into before_n from public.datasets;
  perform set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  execute 'set local role authenticated';
  begin
    perform public.create_dataset('Mixed', null, 'geojson', null, (select val from fx where k = 'mixed'));
  exception when others then raised := true;
  end;
  execute 'reset role';
  select count(*) into after_n from public.datasets;
  insert into tap (line) values (ok(raised and before_n = after_n, 'a file with an out-of-boundary feature is refused entirely'));
end $$;

-- 13: approved rows are read-only.
do $$
declare n int := 0; denied boolean := false;
begin
  perform set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  execute 'set local role authenticated';
  begin
    update public.plantation_areas set remarks = 'edited' where dataset_id = (select val from ids where k = 'draft');
    get diagnostics n = row_count;
  exception when insufficient_privilege then denied := true;
  end;
  execute 'reset role';
  insert into tap (line) values (ok(denied or n = 0, 'approved plantation rows cannot be edited'));
end $$;

-- 14: approving a revision archives and unpublishes the original.
do $$
declare orig uuid := (select val from ids where k = 'draft'); rev uuid; n int;
begin
  perform set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  execute 'set local role authenticated';
  rev := public.create_dataset('Test revision', null, 'geojson', null, (select val from fx where k = 'valid'), orig);
  perform public.submit_dataset(rev);
  perform public.review_dataset(rev, 'APPROVED', null);
  execute 'reset role';
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
  select count(*) into n from public.public_plantations where plantation_code like 'T-%';
  execute 'reset role';
  insert into tap (line) values (ok(
    (select status = 'ARCHIVED' and not is_published from public.datasets where id = orig) and n = 1,
    'approving a revision archives the original; the public sees only the revision'));
end $$;

-- 15: only admins change roles.
do $$
declare agri_raised boolean := false; r text;
begin
  perform set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  execute 'set local role authenticated';
  begin
    perform public.set_user_role('33333333-3333-3333-3333-333333333333', 'agriculturist');
  exception when insufficient_privilege then agri_raised := true;
  end;
  execute 'reset role';
  perform set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  execute 'set local role authenticated';
  perform public.set_user_role('33333333-3333-3333-3333-333333333333', 'agriculturist');
  execute 'reset role';
  select role into r from public.profiles where id = '33333333-3333-3333-3333-333333333333';
  insert into tap (line) values (ok(agri_raised and r = 'agriculturist', 'only an admin can assign roles'));
end $$;

-- 16–17: demo rows are public only when show_demo_data is on.
update public.app_settings set value = 'false'::jsonb where key = 'show_demo_data';
update public.datasets set is_demo = true where status = 'APPROVED' and name = 'Test revision';
update public.plantation_areas set is_demo = true where dataset_id in (select id from public.datasets where name = 'Test revision');
do $$
declare off_n int; on_n int;
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
  select count(*) into off_n from public.public_plantations where plantation_code like 'T-%';
  execute 'reset role';
  update public.app_settings set value = 'true'::jsonb where key = 'show_demo_data';
  execute 'set local role anon';
  select count(*) into on_n from public.public_plantations where plantation_code like 'T-%';
  execute 'reset role';
  insert into tap (line) values (ok(off_n = 0, 'demo rows are hidden from the public by default'));
  insert into tap (line) values (ok(on_n = 1, 'demo rows appear when show_demo_data is on'));
end $$;

-- 18: the sign-up trigger function is not callable through the API.
insert into tap (line) select ok(
  not has_function_privilege('anon', 'public.handle_new_user()', 'execute')
  and not has_function_privilege('authenticated', 'public.handle_new_user()', 'execute'),
  'handle_new_user is not executable by anon/authenticated');

-- 19: reviews are logged, and clients cannot write the log directly.
do $$
declare raised boolean := false;
begin
  perform set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  execute 'set local role authenticated';
  begin
    insert into public.activity_logs (action) values ('forged');
  exception when insufficient_privilege then raised := true;
  end;
  execute 'reset role';
  insert into tap (line) values (ok(
    raised and (select count(*) > 0 from public.activity_logs where action = 'dataset.approved'),
    'reviews are logged and the log cannot be written by clients'));
end $$;

insert into tap (line) select * from finish();
select line from tap order by n;

rollback;
