# Plan 2b — Portal Completion — Design Addendum

Date: 2026-11-20 · Status: approved by the student in chat (2026-11-20)
Parent spec: `2026-11-19-banana-plantation-mapping-design.md` (§5.3, §6, §8). Builds on Plan 2a (`2026-11-20-plan-2a-supabase-core-design.md`).

## Intent
Finish the Agriculturist/Admin portal so the demo can show the complete story. Admins manage the
people who use the system. Everyone can see reports and the audit trail, and fix and resubmit
rejected data. No SQL editor is needed for day-to-day use.

## Decided by the student
- **Admins create accounts inside the portal** with a temporary password (option A).
- The new user **must change the password** at first sign-in.

## Decided by Claude (student approved the design)
- **Map Layers management is skipped.** The public map's layers stay fixed in code, and no `map_layers` table is created.
- **Edge Function `admin-create-user`.**
  - Runs on Supabase. It verifies that the caller's JWT belongs to an **active admin**.
  - It validates: full name required, valid email, role in (`agriculturist`, `admin`), password ≥ 8 characters.
  - It creates the auth user with `email_confirm: true` and `user_metadata.full_name`, sets `profiles.role` and `profiles.must_change_password = true`, and logs `user.created`.
  - The secret/service key exists only as the function's built-in environment variable, never in the repo or frontend.
  - The logic lives in a pure, injectable `handler.ts` so it can be unit-tested with Vitest. `index.ts` is the thin Deno entry point.
- **Users page (admins only):** list (name, email, role, active, last sign-in), change role, activate/deactivate. An admin cannot demote or deactivate themselves (DB-enforced).
- **Account Settings:** display name and password. Changing the password clears `must_change_password` through an RPC.
- **System Settings (admins only):** a switch for `show_demo_data`.
- **Reports:**
  - area and record count by barangay (an inline SVG bar chart plus a table; no chart library);
  - datasets by status;
  - a dataset list;
  - accuracy empty state `Accuracy assessment data has not yet been provided.`;
  - CSV download per table;
  - an "Include demonstration data" toggle, off by default, with rows labelled when it's on.
- **Activity History:** newest first, 50 per page, filter by action, actor names shown.
- **Fixing rejected data (spec §10 step 8).**
  - **My submissions** lists the user's DRAFT/REJECTED datasets with the rejection reason.
  - Plantation code, date collected and remarks can be edited through `update_plantation()` (DRAFT/REJECTED only; uploader or admin).
  - The dataset can then be resubmitted. Geometry and barangay changes need a corrected file upload.
- **The 10 deferred Plan 2a review items** are included, each with a test.

## Left to the builder
- Component breakdown, styling details, and the exact SQL split across migrations.
