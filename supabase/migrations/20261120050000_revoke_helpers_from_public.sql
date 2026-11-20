-- Functions are executable by PUBLIC by default; anon inherited it (the earlier revoke from anon alone
-- had no effect). Keep the helpers for signed-in users only.
revoke execute on function public.app_role() from public, anon;
revoke execute on function public.is_portal_user() from public, anon;
grant execute on function public.app_role() to authenticated;
grant execute on function public.is_portal_user() to authenticated;
