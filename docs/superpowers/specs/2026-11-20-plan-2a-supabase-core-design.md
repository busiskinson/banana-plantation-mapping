# Plan 2a — Supabase Core Workflow — Design Addendum

Date: 2026-11-20 · Status: approved by the student in chat (2026-11-20)
Parent spec: `2026-11-19-banana-plantation-mapping-design.md` (§6 is the full backend design; this file only records what was decided for 2a).

## Intent
Make the core data workflow real for the demo:
1. An Agriculturist or Admin logs in.
2. They upload a plantation file.
3. The system validates it and shows a preview.
4. They submit it for review.
5. An Agriculturist or Admin approves or rejects it.
6. Approved data appears on the public map in `supabase` mode.

## Decided
- **Split:**
  - **2a (this):** core path plus the screens it needs: Login, Overview, Upload, Verification, and Plantation Records (read-only list).
  - **2b (later):** Reports, Activity History, admin user and layer management, Account Settings.
- **Backend:** one free Supabase project, `banana-plantation-mapping`.
  - ref `fvxrteowgausifbideif`, region ap-southeast-1, org "busiskinson's Org". Created 2026-11-20 at $0/month.
  - No local Supabase/Docker. Migrations are applied to the cloud project through the Supabase connection. Each one is also saved as `supabase/migrations/<timestamp>_<name>.sql` so the database can be rebuilt.
- **Accounts:**
  - There is no public sign-up. Accounts are created in the Supabase dashboard (Authentication → Users).
  - A `profiles` row is auto-created by trigger with `role = NULL`, meaning no portal access.
  - The first Admin is promoted with one SQL statement the student runs in the SQL editor (README steps). After that, admins change roles through `set_user_role()`.
- **Self-approval is allowed.** It is recorded as `approval_history.self_review = true` and shown as a "Self-approved" tag.
- **Approval publishes.**
  - Approving a dataset sets `is_published = true`.
  - Approving a revision archives and unpublishes the dataset it revises.
  - Approved rows are read-only.
- **Public read.**
  - `anon` reads `public_plantations`, a view of APPROVED and published rows only. It never sees `attributes` or private columns.
  - Demo rows (`is_demo = true`) appear only when `app_settings.show_demo_data = true`, and are always labelled.
- **Storage.** Original files go in the private bucket `uploads`, at path `<user_id>/<dataset_id>/<filename>`. Only portal users can read them.
- **Validation** happens client-side for the preview and is re-checked in the database:
  - `ST_IsValid`;
  - geometry within the Guindulman boundary;
  - `area_ha > 0`;
  - the barangay must exist.
- **Demo upload files** live in `public/demo-uploads/`, one each for GeoJSON, CSV, KML, KMZ and zipped Shapefile. Every feature is labelled DEMO. They include one deliberately invalid file to show error handling.
- **Supabase free projects pause after about 7 days idle.** The README demo checklist adds: open the dashboard the day before and Restore if paused.
- **Testing:**
  - Vitest unit tests for the parsers, validators and services.
  - A SQL permission test script, `supabase/tests/rls.sql`, run via `execute_sql`. It impersonates anon, agriculturist, admin and a role-less user, and checks each rule from spec §6.3.

## Left to the builder
- Exact migration split.
- Component breakdown.
- Whether the Records list paginates (fine to skip at under 200 rows).
