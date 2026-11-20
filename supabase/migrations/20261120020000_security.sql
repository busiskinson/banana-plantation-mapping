-- Security: RLS, column privileges, workflow functions, public read path (spec §6.2–6.3, Plan 2a Task 2).

-- ── Role helpers (SECURITY DEFINER so policies can call them without RLS recursion) ──
create or replace function public.app_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = auth.uid() and active
$$;

create or replace function public.is_portal_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.app_role() in ('agriculturist', 'admin'), false)
$$;

-- The sign-up trigger must not be callable through the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ── Table privileges: clients may only SELECT (filtered by RLS) plus a few column updates ──
do $$
declare t text;
begin
  foreach t in array array['profiles','study_areas','barangays','data_sources','datasets',
                           'plantation_areas','approval_history','activity_logs','app_settings']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select on table public.%I to anon, authenticated', t);
  end loop;
end $$;
revoke all on sequence public.activity_logs_id_seq from anon, authenticated;

grant update (full_name) on public.profiles to authenticated;
grant update (name, data_source_id) on public.datasets to authenticated;
grant update (plantation_code, barangay_id, date_collected, remarks, attributes, updated_by)
  on public.plantation_areas to authenticated;
grant update (value) on public.app_settings to authenticated;

-- ── Policies ──
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_portal_user());
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy reference_read_study_areas on public.study_areas for select to anon, authenticated using (true);
create policy reference_read_barangays on public.barangays for select to anon, authenticated using (true);
create policy reference_read_data_sources on public.data_sources for select to anon, authenticated using (true);

create policy datasets_select on public.datasets for select to authenticated
  using (public.is_portal_user());
create policy datasets_update_unreviewed on public.datasets for update to authenticated
  using (public.is_portal_user() and status in ('DRAFT', 'REJECTED')
         and (uploaded_by = auth.uid() or public.app_role() = 'admin'))
  with check (status in ('DRAFT', 'REJECTED'));

create policy plantations_select on public.plantation_areas for select to authenticated
  using (public.is_portal_user());
create policy plantations_update_unreviewed on public.plantation_areas for update to authenticated
  using (public.is_portal_user() and status in ('DRAFT', 'REJECTED')
         and (created_by = auth.uid() or public.app_role() = 'admin'))
  with check (status in ('DRAFT', 'REJECTED'));

create policy approval_history_select on public.approval_history for select to authenticated
  using (public.is_portal_user());
create policy activity_logs_select on public.activity_logs for select to authenticated
  using (public.is_portal_user());

create policy app_settings_read on public.app_settings for select to anon, authenticated using (true);
create policy app_settings_admin_update on public.app_settings for update to authenticated
  using (public.app_role() = 'admin') with check (public.app_role() = 'admin');

-- ── Public read path: definer function (does the filtering) behind an invoker view ──
create or replace function public.get_public_plantations()
returns table (
  id uuid,
  plantation_code text,
  barangay text,
  barangay_psgc text,
  area_ha numeric,
  date_collected date,
  status text,
  is_demo boolean,
  source text,
  geojson jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.plantation_code, b.name, b.psgc_code, p.area_ha, p.date_collected, p.status,
         p.is_demo, s.name, extensions.ST_AsGeoJSON(p.geom)::jsonb
  from public.plantation_areas p
  join public.datasets d on d.id = p.dataset_id
  join public.barangays b on b.id = p.barangay_id
  left join public.data_sources s on s.id = d.data_source_id
  where d.status = 'APPROVED' and d.is_published and p.status = 'APPROVED'
    and (not p.is_demo
         or coalesce((select value = 'true'::jsonb from public.app_settings where key = 'show_demo_data'), false))
$$;

create view public.public_plantations with (security_invoker = true) as
  select * from public.get_public_plantations();
grant select on public.public_plantations to anon, authenticated;

-- ── Logging helper (internal) ──
create or replace function public.log_activity(p_action text, p_entity_type text, p_entity_id uuid, p_details jsonb default null)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.activity_logs (actor, action, entity_type, entity_id, details)
  values (auth.uid(), p_action, p_entity_type, p_entity_id, p_details)
$$;

-- ── Workflow RPCs ──
create or replace function public.create_dataset(
  p_name text,
  p_data_source_id uuid,
  p_file_format text,
  p_original_file_path text,
  p_features jsonb,
  p_revision_of uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_area extensions.geometry;
  v_feature jsonb;
  v_props jsonb;
  v_i int;
  v_geom extensions.geometry;
  v_brgy_id uuid;
  v_brgy_geom extensions.geometry;
  v_date date;
  v_count int := 0;
begin
  if not public.is_portal_user() then
    raise exception 'Only the Municipal Agriculturist or an administrator can upload data.'
      using errcode = 'insufficient_privilege';
  end if;
  if p_features is null or jsonb_typeof(p_features -> 'features') is distinct from 'array'
     or jsonb_array_length(p_features -> 'features') = 0 then
    raise exception 'The file contains no features.' using errcode = '22023';
  end if;
  if p_revision_of is not null
     and not exists (select 1 from public.datasets where id = p_revision_of and status = 'APPROVED') then
    raise exception 'Only an approved dataset can be revised.' using errcode = '22023';
  end if;

  select geom into v_area from public.study_areas where name = 'Guindulman';

  insert into public.datasets (name, data_source_id, file_format, original_file_path, status, revision_of, uploaded_by)
  values (p_name, p_data_source_id, p_file_format, p_original_file_path, 'DRAFT', p_revision_of, auth.uid())
  returning id into v_id;

  for v_feature, v_i in
    select f, ord::int from jsonb_array_elements(p_features -> 'features') with ordinality as t(f, ord)
  loop
    v_props := coalesce(v_feature -> 'properties', '{}'::jsonb);

    begin
      v_geom := extensions.ST_Multi(extensions.ST_SetSRID(extensions.ST_GeomFromGeoJSON(v_feature ->> 'geometry'), 4326));
    exception when others then
      raise exception 'Feature %: geometry could not be read.', v_i using errcode = '22023';
    end;
    if extensions.GeometryType(v_geom) <> 'MULTIPOLYGON' then
      raise exception 'Feature %: geometry must be a polygon.', v_i using errcode = '22023';
    end if;
    if not extensions.ST_IsValid(v_geom) then
      raise exception 'Feature %: polygon is invalid (%).', v_i, extensions.ST_IsValidReason(v_geom) using errcode = '22023';
    end if;
    if not extensions.ST_Within(v_geom, v_area) then
      raise exception 'Feature %: polygon is outside the Guindulman boundary.', v_i using errcode = '22023';
    end if;

    select id, geom into v_brgy_id, v_brgy_geom from public.barangays where psgc_code = v_props ->> 'barangay_psgc';
    if v_brgy_id is null then
      raise exception 'Feature %: unknown barangay code "%".', v_i, coalesce(v_props ->> 'barangay_psgc', '') using errcode = '22023';
    end if;
    if not extensions.ST_Intersects(v_geom, v_brgy_geom) then
      raise exception 'Feature %: polygon does not lie in the stated barangay.', v_i using errcode = '22023';
    end if;

    begin
      v_date := (v_props ->> 'date_collected')::date;
    exception when others then
      raise exception 'Feature %: invalid date_collected (use YYYY-MM-DD).', v_i using errcode = '22023';
    end;
    if v_date is null then
      raise exception 'Feature %: missing date_collected.', v_i using errcode = '22023';
    end if;

    insert into public.plantation_areas
      (plantation_code, dataset_id, barangay_id, area_ha, geom, date_collected, status, remarks, attributes, created_by, updated_by)
    values (
      coalesce(nullif(trim(v_props ->> 'plantation_code'), ''), 'P-' || lpad(v_i::text, 3, '0')),
      v_id,
      v_brgy_id,
      greatest(round((extensions.ST_Area(v_geom::extensions.geography) / 10000)::numeric, 2), 0.01),
      v_geom,
      v_date,
      'DRAFT',
      v_props ->> 'remarks',
      v_props - array['plantation_code', 'barangay_psgc', 'barangay', 'date_collected', 'remarks', 'area_ha'],
      auth.uid(),
      auth.uid()
    );
    v_count := v_count + 1;
  end loop;

  perform public.log_activity('dataset.created', 'dataset', v_id, jsonb_build_object('features', v_count, 'name', p_name));
  return v_id;
end;
$$;

create or replace function public.submit_dataset(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare d public.datasets;
begin
  if not public.is_portal_user() then
    raise exception 'Only portal users can submit datasets.' using errcode = 'insufficient_privilege';
  end if;
  select * into d from public.datasets where id = p_id for update;
  if not found then
    raise exception 'Dataset not found.' using errcode = 'no_data_found';
  end if;
  if d.uploaded_by is distinct from auth.uid() and public.app_role() <> 'admin' then
    raise exception 'Only the uploader or an administrator can submit this dataset.' using errcode = 'insufficient_privilege';
  end if;
  if d.status not in ('DRAFT', 'REJECTED') then
    raise exception 'Only draft or rejected datasets can be submitted (this one is %).', d.status using errcode = '22023';
  end if;
  update public.datasets
     set status = 'PENDING', submitted_at = now(), reviewed_by = null, reviewed_at = null, review_reason = null
   where id = p_id;
  update public.plantation_areas set status = 'PENDING' where dataset_id = p_id;
  perform public.log_activity('dataset.submitted', 'dataset', p_id, null);
end;
$$;

create or replace function public.review_dataset(p_id uuid, p_decision text, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  d public.datasets;
  v_reason text := nullif(trim(coalesce(p_reason, '')), '');
  v_self boolean;
begin
  if not public.is_portal_user() then
    raise exception 'Only the Municipal Agriculturist or an administrator can review data.' using errcode = 'insufficient_privilege';
  end if;
  if p_decision not in ('APPROVED', 'REJECTED') then
    raise exception 'Decision must be APPROVED or REJECTED.' using errcode = '22023';
  end if;
  if p_decision = 'REJECTED' and v_reason is null then
    raise exception 'Rejection needs a reason.' using errcode = '22023';
  end if;
  select * into d from public.datasets where id = p_id for update;
  if not found then
    raise exception 'Dataset not found.' using errcode = 'no_data_found';
  end if;
  if d.status <> 'PENDING' then
    raise exception 'Only pending datasets can be reviewed (this one is %).', d.status using errcode = '22023';
  end if;

  v_self := coalesce(d.uploaded_by = auth.uid(), false);

  update public.datasets
     set status = p_decision, reviewed_by = auth.uid(), reviewed_at = now(), review_reason = v_reason,
         is_published = (p_decision = 'APPROVED')
   where id = p_id;
  update public.plantation_areas set status = p_decision where dataset_id = p_id;

  if p_decision = 'APPROVED' and d.revision_of is not null then
    update public.datasets set status = 'ARCHIVED', is_published = false where id = d.revision_of;
    update public.plantation_areas set status = 'ARCHIVED' where dataset_id = d.revision_of;
    perform public.log_activity('dataset.archived', 'dataset', d.revision_of, jsonb_build_object('replaced_by', p_id));
  end if;

  insert into public.approval_history (dataset_id, decision, reason, decided_by, self_review)
  values (p_id, p_decision, v_reason, auth.uid(), v_self);

  perform public.log_activity(
    case when p_decision = 'APPROVED' then 'dataset.approved' else 'dataset.rejected' end,
    'dataset', p_id, jsonb_build_object('self_review', v_self, 'reason', v_reason));
end;
$$;

create or replace function public.set_published(p_id uuid, p_published boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_portal_user() then
    raise exception 'Only portal users can change publication.' using errcode = 'insufficient_privilege';
  end if;
  update public.datasets set is_published = p_published where id = p_id and status = 'APPROVED';
  if not found then
    raise exception 'Only approved datasets can be published or unpublished.' using errcode = '22023';
  end if;
  perform public.log_activity(case when p_published then 'dataset.published' else 'dataset.unpublished' end, 'dataset', p_id, null);
end;
$$;

create or replace function public.set_user_role(p_user uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.app_role() is distinct from 'admin' then
    raise exception 'Only an administrator can assign roles.' using errcode = 'insufficient_privilege';
  end if;
  if p_role is not null and p_role not in ('agriculturist', 'admin') then
    raise exception 'Role must be agriculturist, admin, or empty.' using errcode = '22023';
  end if;
  if p_user = auth.uid() and p_role is distinct from 'admin' then
    raise exception 'You cannot remove your own administrator role.' using errcode = '22023';
  end if;
  update public.profiles set role = p_role where id = p_user;
  if not found then
    raise exception 'User not found.' using errcode = 'no_data_found';
  end if;
  perform public.log_activity('user.role_changed', 'profile', p_user, jsonb_build_object('role', p_role));
end;
$$;

-- ── Function privileges ──
revoke execute on function public.log_activity(text, text, uuid, jsonb) from public, anon, authenticated;
revoke execute on function public.create_dataset(text, uuid, text, text, jsonb, uuid) from public, anon;
revoke execute on function public.submit_dataset(uuid) from public, anon;
revoke execute on function public.review_dataset(uuid, text, text) from public, anon;
revoke execute on function public.set_published(uuid, boolean) from public, anon;
revoke execute on function public.set_user_role(uuid, text) from public, anon;
grant execute on function public.create_dataset(text, uuid, text, text, jsonb, uuid) to authenticated;
grant execute on function public.submit_dataset(uuid) to authenticated;
grant execute on function public.review_dataset(uuid, text, text) to authenticated;
grant execute on function public.set_published(uuid, boolean) to authenticated;
grant execute on function public.set_user_role(uuid, text) to authenticated;
grant execute on function public.app_role() to anon, authenticated;
grant execute on function public.is_portal_user() to anon, authenticated;
grant execute on function public.get_public_plantations() to anon, authenticated;
