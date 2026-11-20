-- Resubmitting a rejected revision must not reopen the "one open revision" rule:
-- refuse when the revised dataset is no longer APPROVED (already replaced) or when another
-- revision of it is open (DRAFT / PENDING / APPROVED).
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
  if d.revision_of is not null then
    if not exists (select 1 from public.datasets where id = d.revision_of and status = 'APPROVED') then
      raise exception 'The dataset this revises is no longer the current version. Upload a new revision instead.' using errcode = '22023';
    end if;
    if exists (select 1 from public.datasets
                where revision_of = d.revision_of and id <> d.id and status in ('DRAFT', 'PENDING', 'APPROVED')) then
      raise exception 'This dataset already has an open revision.' using errcode = '22023';
    end if;
  end if;
  update public.datasets
     set status = 'PENDING', submitted_at = now(), reviewed_by = null, reviewed_at = null, review_reason = null
   where id = p_id;
  update public.plantation_areas set status = 'PENDING' where dataset_id = p_id;
  perform public.log_activity('dataset.submitted', 'dataset', p_id, null);
end;
$$;
