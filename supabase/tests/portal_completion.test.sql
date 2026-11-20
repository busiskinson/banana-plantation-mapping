-- pgTAP: Plan 2b user administration, plantation editing, activity, submissions, create_dataset fixes.
-- Throwaway users (rolled back): agri1 1111…, admin 2222…, norole 3333…, agri2 4444…, agri3 5555…
begin;
create temp table tap (n serial primary key, line text);
create temp table ids (k text primary key, val uuid);
grant select on ids to authenticated;
select plan(14);

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','00000000-0000-0000-0000-000000000000','authenticated','authenticated','agri1@test.invalid','{"full_name":"Agri One"}'),
 ('22222222-2222-2222-2222-222222222222','00000000-0000-0000-0000-000000000000','authenticated','authenticated','admin@test.invalid','{"full_name":"Admin"}'),
 ('33333333-3333-3333-3333-333333333333','00000000-0000-0000-0000-000000000000','authenticated','authenticated','norole@test.invalid','{"full_name":"No Role"}'),
 ('44444444-4444-4444-4444-444444444444','00000000-0000-0000-0000-000000000000','authenticated','authenticated','agri2@test.invalid','{"full_name":"Agri Two"}'),
 ('55555555-5555-5555-5555-555555555555','00000000-0000-0000-0000-000000000000','authenticated','authenticated','agri3@test.invalid','{"full_name":"Agri Three"}');
update public.profiles set role = 'agriculturist'
  where id in ('11111111-1111-1111-1111-111111111111','44444444-4444-4444-4444-444444444444','55555555-5555-5555-5555-555555555555');
update public.profiles set role = 'admin' where id = '22222222-2222-2222-2222-222222222222';

create temp table fx (val jsonb);
insert into fx values ('{"type":"FeatureCollection","features":[{"type":"Feature","properties":{"plantation_code":"T-001","barangay_psgc":"PH0701223017","date_collected":"2026-03-01"},"geometry":{"type":"Polygon","coordinates":[[[124.4300,9.7850],[124.4310,9.7850],[124.4310,9.7860],[124.4300,9.7860],[124.4300,9.7850]]]}}]}');
grant select on fx to authenticated;

-- Setup: agri1 has one REJECTED and one PENDING dataset; admin has one APPROVED dataset.
do $$
declare rej uuid; pend uuid; appr uuid;
begin
  perform set_config('request.jwt.claims','{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',true);
  execute 'set local role authenticated';
  rej := public.create_and_submit_dataset('to reject', null, 'geojson', null, (select val from fx));
  pend := public.create_and_submit_dataset('pending', null, 'geojson', null, (select val from fx));
  execute 'reset role';
  perform set_config('request.jwt.claims','{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',true);
  execute 'set local role authenticated';
  perform public.review_dataset(rej, 'REJECTED', 'Wrong date');
  appr := public.create_and_submit_dataset('approved', null, 'geojson', null, (select val from fx));
  perform public.review_dataset(appr, 'APPROVED', null);
  execute 'reset role';
  insert into ids values ('rej', rej), ('pend', pend), ('appr', appr);
  insert into ids select 'rej_row', id from public.plantation_areas where dataset_id = rej;
  insert into ids select 'pend_row', id from public.plantation_areas where dataset_id = pend;
end $$;

-- (a) list_users: admin only, includes email.
do $$
declare agri_raised boolean := false; n int; has_email boolean;
begin
  perform set_config('request.jwt.claims','{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',true);
  execute 'set local role authenticated';
  begin perform * from public.list_users(); exception when insufficient_privilege then agri_raised := true; end;
  execute 'reset role';
  perform set_config('request.jwt.claims','{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',true);
  execute 'set local role authenticated';
  select count(*), bool_and(email is not null) into n, has_email from public.list_users();
  execute 'reset role';
  insert into tap (line) values (ok(agri_raised, 'list_users is refused to non-admins'));
  insert into tap (line) values (ok(n >= 5 and has_email, 'list_users returns every account with its email'));
end $$;

-- (b) deactivation: never yourself; a deactivated user loses portal access.
do $$
declare self_raised boolean := false; portal boolean;
begin
  perform set_config('request.jwt.claims','{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',true);
  execute 'set local role authenticated';
  begin perform public.set_user_active('22222222-2222-2222-2222-222222222222', false);
  exception when others then self_raised := sqlerrm like '%You cannot deactivate your own account.%'; end;
  perform public.set_user_active('44444444-4444-4444-4444-444444444444', false);
  execute 'reset role';
  perform set_config('request.jwt.claims','{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}',true);
  execute 'set local role authenticated';
  portal := public.is_portal_user();
  execute 'reset role';
  insert into tap (line) values (ok(self_raised, 'an admin cannot deactivate their own account'));
  insert into tap (line) values (ok(not portal, 'a deactivated user has no portal access'));
end $$;

-- (c) clear_password_change_flag touches only the caller.
update public.profiles set must_change_password = true
  where id in ('11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222');
do $$
begin
  perform set_config('request.jwt.claims','{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',true);
  execute 'set local role authenticated';
  perform public.clear_password_change_flag();
  execute 'reset role';
  insert into tap (line) values (ok(
    (select not must_change_password from public.profiles where id = '11111111-1111-1111-1111-111111111111')
    and (select must_change_password from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
    'clear_password_change_flag clears only the caller''s own flag'));
end $$;

-- (d) update_plantation: own REJECTED row yes (sets updated_by); PENDING row no; blank code no.
do $$
declare pend_raised boolean := false; blank_raised boolean := false;
begin
  perform set_config('request.jwt.claims','{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',true);
  execute 'set local role authenticated';
  perform public.update_plantation((select val from ids where k='rej_row'), 'T-001b', '2026-03-05', 'date fixed');
  begin perform public.update_plantation((select val from ids where k='pend_row'), 'X', '2026-03-05', null);
  exception when others then pend_raised := true; end;
  begin perform public.update_plantation((select val from ids where k='rej_row'), '  ', '2026-03-05', null);
  exception when others then blank_raised := sqlerrm like '%Plantation code is required.%'; end;
  execute 'reset role';
  insert into tap (line) values (ok(
    (select plantation_code = 'T-001b' and date_collected = '2026-03-05' and remarks = 'date fixed'
            and updated_by = '11111111-1111-1111-1111-111111111111'
       from public.plantation_areas where id = (select val from ids where k='rej_row')),
    'the uploader can edit their rejected row; updated_by is the caller'));
  insert into tap (line) values (ok(pend_raised, 'a PENDING row cannot be edited'));
  insert into tap (line) values (ok(blank_raised, 'a blank plantation code is refused'));
end $$;

-- (e) another agriculturist cannot edit it; an admin can.
do $$
declare other_raised boolean := false;
begin
  perform set_config('request.jwt.claims','{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}',true);
  execute 'set local role authenticated';
  begin perform public.update_plantation((select val from ids where k='rej_row'), 'HACK', '2026-03-05', null);
  exception when insufficient_privilege then other_raised := true; end;
  execute 'reset role';
  perform set_config('request.jwt.claims','{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',true);
  execute 'set local role authenticated';
  perform public.update_plantation((select val from ids where k='rej_row'), 'T-001c', '2026-03-05', 'admin fix');
  execute 'reset role';
  insert into tap (line) values (ok(other_raised and
    (select plantation_code = 'T-001c' from public.plantation_areas where id = (select val from ids where k='rej_row')),
    'only the uploader or an admin can edit a rejected row'));
end $$;

-- (f) get_activity: names for portal users; refused to role-less users.
do $$
declare named boolean; norole_raised boolean := false;
begin
  perform set_config('request.jwt.claims','{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',true);
  execute 'set local role authenticated';
  select bool_and(actor_name is not null) and count(*) > 0 into named from public.get_activity(50, 0, 'dataset.rejected');
  execute 'reset role';
  perform set_config('request.jwt.claims','{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}',true);
  execute 'set local role authenticated';
  begin perform * from public.get_activity(); exception when insufficient_privilege then norole_raised := true; end;
  execute 'reset role';
  insert into tap (line) values (ok(named and norole_raised, 'get_activity shows actor names to portal users only'));
end $$;

-- (g) list_my_submissions: only my DRAFT/REJECTED datasets.
do $$
declare n int; rej_ok boolean;
begin
  perform set_config('request.jwt.claims','{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',true);
  execute 'set local role authenticated';
  select count(*), bool_and(status = 'REJECTED' and review_reason = 'Wrong date') into n, rej_ok from public.list_my_submissions();
  execute 'reset role';
  insert into tap (line) values (ok(n = 1 and rej_ok, 'list_my_submissions returns only my rejected/draft datasets, with the reason'));
end $$;

-- (h) only one open revision per approved dataset.
do $$
declare raised boolean := false;
begin
  perform set_config('request.jwt.claims','{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',true);
  execute 'set local role authenticated';
  perform public.create_dataset('rev 1', null, 'geojson', null, (select val from fx), (select val from ids where k='appr'));
  begin perform public.create_dataset('rev 2', null, 'geojson', null, (select val from fx), (select val from ids where k='appr'));
  exception when others then raised := sqlerrm like '%This dataset already has an open revision.%'; end;
  execute 'reset role';
  insert into tap (line) values (ok(raised, 'a second open revision of the same dataset is refused'));
end $$;

-- (i) create_dataset refuses to run without the study-area boundary.
update public.study_areas set name = 'Guindulman (hidden)' where name = 'Guindulman';
do $$
declare raised boolean := false;
begin
  perform set_config('request.jwt.claims','{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',true);
  execute 'set local role authenticated';
  begin perform public.create_dataset('no boundary', null, 'geojson', null, (select val from fx));
  exception when others then raised := sqlerrm like '%Study area boundary is missing.%'; end;
  execute 'reset role';
  insert into tap (line) values (ok(raised, 'uploads are refused if the study-area boundary is missing'));
end $$;
update public.study_areas set name = 'Guindulman' where name = 'Guindulman (hidden)';

-- (j) must_change_password column exists with a safe default.
insert into tap (line) select col_default_is('public', 'profiles', 'must_change_password', 'false', 'must_change_password defaults to false');

insert into tap (line) select * from finish();
select line from tap order by n;
rollback;
