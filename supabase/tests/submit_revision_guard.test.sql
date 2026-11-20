-- pgTAP: resubmitting a rejected revision cannot create duplicate published revisions. Rolls back.
begin;
create temp table r (n serial, line text);
select plan(3);
insert into auth.users (id, instance_id, aud, role, email) values ('22222222-2222-2222-2222-222222222222','00000000-0000-0000-0000-000000000000','authenticated','authenticated','admin@test.invalid');
update public.profiles set role='admin' where id='22222222-2222-2222-2222-222222222222';
do $$
declare p uuid; a uuid; b uuid; c uuid; raised_open boolean := false; raised_archived boolean := false; plain_ok boolean;
  fc jsonb := '{"type":"FeatureCollection","features":[{"type":"Feature","properties":{"plantation_code":"R-1","barangay_psgc":"PH0701223017","date_collected":"2026-03-01"},"geometry":{"type":"Polygon","coordinates":[[[124.4300,9.7850],[124.4310,9.7850],[124.4310,9.7860],[124.4300,9.7860],[124.4300,9.7850]]]}}]}';
begin
  perform set_config('request.jwt.claims','{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',true);
  execute 'set local role authenticated';
  p := public.create_and_submit_dataset('parent', null, 'geojson', null, fc);
  perform public.review_dataset(p, 'APPROVED', null);
  a := public.create_and_submit_dataset('rev A', null, 'geojson', null, fc, p);
  perform public.review_dataset(a, 'REJECTED', 'redo');
  b := public.create_and_submit_dataset('rev B', null, 'geojson', null, fc, p);
  begin perform public.submit_dataset(a); exception when others then raised_open := sqlerrm like '%already has an open revision%'; end;
  perform public.review_dataset(b, 'APPROVED', null);
  begin perform public.submit_dataset(a); exception when others then raised_archived := sqlerrm like '%no longer the current version%'; end;
  c := public.create_and_submit_dataset('plain', null, 'geojson', null, fc);
  perform public.review_dataset(c, 'REJECTED', 'fix');
  perform public.submit_dataset(c);
  select status = 'PENDING' into plain_ok from public.datasets where id = c;
  execute 'reset role';
  insert into r(line) values (ok(raised_open, 'a rejected revision cannot be resubmitted while another revision is open'));
  insert into r(line) values (ok(raised_archived, 'a rejected revision of an archived dataset cannot be resubmitted'));
  insert into r(line) values (ok(plain_ok, 'an ordinary rejected dataset can still be resubmitted'));
end $$;
insert into r(line) select * from finish();
select line from r order by n;
rollback;
