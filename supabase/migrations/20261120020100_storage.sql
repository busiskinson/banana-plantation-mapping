-- Private bucket for original uploaded files (Plan 2a Task 2).
-- Path convention: <user_id>/<dataset_temp_id>/<filename>
insert into storage.buckets (id, name, public, file_size_limit)
values ('uploads', 'uploads', false, 52428800)
on conflict (id) do nothing;

create policy "Portal users upload into their own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'uploads'
    and public.is_portal_user()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Portal users read uploaded files"
  on storage.objects for select to authenticated
  using (bucket_id = 'uploads' and public.is_portal_user());
