-- Upload + submit in ONE transaction, so a failure never leaves an orphaned DRAFT
-- (and retrying never creates a duplicate). Both inner functions re-check the caller's role.
create or replace function public.create_and_submit_dataset(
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
declare v_id uuid;
begin
  v_id := public.create_dataset(p_name, p_data_source_id, p_file_format, p_original_file_path, p_features, p_revision_of);
  perform public.submit_dataset(v_id);
  return v_id;
end;
$$;
revoke execute on function public.create_and_submit_dataset(text, uuid, text, text, jsonb, uuid) from public, anon;
grant execute on function public.create_and_submit_dataset(text, uuid, text, text, jsonb, uuid) to authenticated;
