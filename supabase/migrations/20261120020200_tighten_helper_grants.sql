-- Anonymous visitors never need the role helpers (no anon policy calls them).
revoke execute on function public.app_role() from anon;
revoke execute on function public.is_portal_user() from anon;
