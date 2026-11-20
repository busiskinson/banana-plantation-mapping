-- No editing UI exists in Plan 2a, and direct column updates could bypass invariants that
-- create_dataset enforces (is_demo derived from the source, polygon-in-barangay check, audit fields).
-- Editing will return in Plan 2b through a role-checked function.
revoke update on public.datasets from authenticated;
revoke update on public.plantation_areas from authenticated;
drop policy if exists datasets_update_unreviewed on public.datasets;
drop policy if exists plantations_update_unreviewed on public.plantation_areas;
