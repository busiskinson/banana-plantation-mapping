# Plan 2b — Portal Completion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Complete the portal:
- admin account creation (Edge Function, temporary password, forced password change);
- Users, Account Settings, System Settings;
- Reports with CSV, Activity History;
- editing and resubmitting rejected data;
- the 10 deferred 2a review items.

**Architecture:**
- **Database:** new rules live in role-checked `SECURITY DEFINER` RPCs, with pgTAP tests, exactly like 2a.
- **Account creation:** one Supabase Edge Function (Deno). Its testable logic is in `handler.ts` with injected clients, and `index.ts` only wires Deno, CORS and the Supabase clients.
- **Frontend:** new portal pages call `portal-service.js` / `admin-service.js`. Admin-only routes use `RequireRole roles={['admin']}`.

**Tech Stack:** as Plan 2a. The Edge Function uses Deno with `npm:@supabase/supabase-js@2` and is deployed with the Supabase MCP `deploy_edge_function`. No new frontend dependencies.

**Spec:** `docs/superpowers/specs/2026-11-20-plan-2b-portal-completion-design.md` (+ parent spec §5.3, §6, §8).

## Global Constraints
- **Supabase project:** ref `fvxrteowgausifbideif`. All DDL goes through `apply_migration`, with the same SQL saved to `supabase/migrations/`. pgTAP files go in `supabase/tests/`, are run via `execute_sql`, return all lines from one SELECT, and roll back.
- **Secret key:** the service/secret key is used **only** inside the Edge Function via `Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')`. It never appears in the repo, `.env*` or the frontend.
- **Admin protections:** an admin can never demote, deactivate or remove the must-change flag of another user except through RPCs that check `app_role() = 'admin'`. An admin can never demote or deactivate **themselves**.
- **Deactivated users:** `profiles.active = false` means `app_role()` returns NULL, so they have no portal access (already true in 2a).
- **Demo data:** stays labelled with `<DemoDataBadge />` everywhere it appears (Reports with the demo toggle, Records, Verification).
- **Copy:**
  - Accuracy empty state (exact): `Accuracy assessment data has not yet been provided.`
  - Forced-change notice (exact): `Please set a new password before continuing.`
- **Regression:** all existing tests (128 Vitest, pgTAP rls 19, schema 17, dataset_features 3, demo_flag 2, review_fixes 8) keep passing.
- **Credentials:** Claude never types passwords. Creating real accounts in the browser is done by the student.
- **Commits:** each task ends with a commit whose message ends `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus
1. **New user's first sign-in:** they land on Account Settings with the forced-change notice. Every other portal link redirects back until the password is changed. *(Task 3 test.)*
2. **Admin tries to demote or deactivate themselves:** the UI disables the controls, and the DB raises `You cannot remove your own administrator role.` / `You cannot deactivate your own account.` *(Task 1 pgTAP + Task 5 test.)*
3. **Create-user validation:**
   - an existing email gives `An account with this email already exists.`;
   - a short password gives `Password must be at least 8 characters.`;
   - a non-admin caller gets HTTP 403.

   *(Task 2 tests.)*
4. **Reports with zero approved data:** empty states instead of an empty chart, and the CSV still downloads with headers. *(Task 6 test.)*
5. **Editing an APPROVED or PENDING row via the RPC is refused.** Editing someone else's rejected row is refused unless the caller is an admin. *(Task 1 pgTAP.)*

---

### Task 1: Database — admin & editing RPCs, deferred DB fixes

**Files:**
- Create: `supabase/migrations/20261120070000_portal_completion.sql`, `supabase/tests/portal_completion.test.sql`

**Interfaces:**
- Produces:
  - **Column:** `profiles.must_change_password boolean not null default false`.
  - `list_users() returns table(id uuid, email text, full_name text, role text, active boolean, must_change_password boolean, created_at timestamptz, last_sign_in_at timestamptz)`. Admin only (else `insufficient_privilege`). Reads `auth.users` joined with `profiles`, ordered by `created_at`.
  - `set_user_active(p_user uuid, p_active boolean) returns void`. Admin only. Raises `You cannot deactivate your own account.` for self. Logs `user.activated`/`user.deactivated`.
  - `clear_password_change_flag() returns void`. Any signed-in user; it clears only the caller's own flag. Logs `user.password_changed`.
  - `update_plantation(p_id uuid, p_plantation_code text, p_date_collected date, p_remarks text) returns void`. Portal user; the row must be DRAFT or REJECTED; the caller must be `created_by` or an admin (else `insufficient_privilege`). It sets `updated_by = auth.uid()`. A blank code raises `Plantation code is required.` Logs `plantation.updated`.
  - `get_activity(p_limit int default 50, p_offset int default 0, p_action text default null) returns table(id bigint, created_at timestamptz, action text, entity_type text, entity_id uuid, details jsonb, actor_name text)`. Portal users only; newest first.
  - `list_my_submissions() returns table(id uuid, name text, status text, review_reason text, reviewed_at timestamptz, feature_count int, is_demo boolean)`. The caller's DRAFT/REJECTED datasets.
- **Fixes:**
  - `create_dataset` raises `Study area boundary is missing.` when the Guindulman row is absent.
  - `create_dataset` raises `This dataset already has an open revision.` when `p_revision_of` already has a non-REJECTED, non-ARCHIVED revision.

- [ ] **Step 1: Failing pgTAP.** `portal_completion.test.sql` uses 2a's DO-block impersonation pattern. It asserts:
  - (a) `list_users` raises for agri and returns ≥2 rows for admin, including `email`;
  - (b) admin `set_user_active(self,false)` raises with the exact message; admin deactivating agri works, and agri then has `is_portal_user() = false`;
  - (c) `clear_password_change_flag` only clears the caller's flag;
  - (d) agri `update_plantation` on their own REJECTED row works and sets `updated_by`, but on a PENDING row it raises;
  - (e) a second agri cannot edit the first agri's rejected row, but an admin can;
  - (f) `get_activity` returns `actor_name` and refuses a role-less user;
  - (g) `list_my_submissions` returns only the caller's DRAFT/REJECTED datasets;
  - (h) a second open revision of the same approved dataset raises.
- [ ] **Step 2:** Run via `execute_sql`. Expected: failures.
- [ ] **Step 3:** Write and apply the migration (`create_dataset` re-created with the two fixes). Save the file.
- [ ] **Step 4:** Re-run `portal_completion`, `rls`, `review_fixes` and `demo_flag`. Expected: all `ok`.
- [ ] **Step 5:** Run `get_advisors` (security). Expected: no ERROR.
- [ ] **Step 6:** Commit `feat(db): user admin, plantation editing, activity and submissions RPCs`.

### Task 2: Edge Function `admin-create-user`

**Files:**
- Create: `supabase/functions/admin-create-user/handler.ts`, `supabase/functions/admin-create-user/index.ts`
- Test: `supabase/functions/admin-create-user/handler.test.ts` (run by Vitest; add `supabase/functions/**/*.test.ts` to Vitest `include`)

**Interfaces:**
- Produces:
  - `handleCreateUser(req: { authorization: string | null, body: unknown }, deps: { getCaller(jwt): Promise<{id}|null>, getRole(id): Promise<{role, active}|null>, createUser({email,password,full_name}): Promise<{id}|{error:string}>, setProfile(id, {role, must_change_password:true}), log(actorId, userId, role) }) → Promise<{ status: number, json: object }>`.
  - **Responses:**
    - 401 when there is no or a bad JWT;
    - 403 `Only an administrator can create accounts.`;
    - 400 with `Full name is required.` / `Enter a valid email address.` / `Role must be agriculturist or admin.` / `Password must be at least 8 characters.`;
    - 409 `An account with this email already exists.` (when createUser's error mentions already registered or exists);
    - 201 `{ id }`.
  - `index.ts`:
    - `Deno.serve` with CORS (`Access-Control-Allow-Origin: *`, allow headers `authorization, x-client-info, apikey, content-type`) and OPTIONS handling;
    - builds an anon client with the caller's Authorization for `getCaller`;
    - builds a service-role client for `getRole`, `createUser` (`auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name } })`), `setProfile` and `log`.
  - Frontend `src/services/admin-service.js` `createUser({ fullName, email, role, password })`: calls `supabase.functions.invoke('admin-create-user', { body })`, throws `Error(json.error)` on non-2xx, and returns the id.

- [ ] **Step 1: Failing tests** in `handler.test.ts`, one per response above, plus: on success, `setProfile` is called with `must_change_password: true` and the email is trimmed and lower-cased.
- [ ] **Step 2:** Run `npx vitest run supabase/functions`. Expected: FAIL.
- [ ] **Step 3:** Implement `handler.ts` (no Deno APIs) and `index.ts`.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Deploy with `deploy_edge_function` (name `admin-create-user`, `verify_jwt: true`, files `index.ts` and `handler.ts`). Smoke test with `curl` without a JWT. Expected: 401.
- [ ] **Step 6:** Add `admin-service.js` with an `admin-service.test.js` that uses a fake `functions.invoke`: a 409 body surfaces as its message.
- [ ] **Step 7:** Commit `feat: admin-create-user Edge Function with temporary password`.

### Task 3: Auth upgrades — forced password change, admin routes, deferred auth fixes

**Files:**
- Modify: `src/auth/AuthProvider.jsx`, `src/auth/RequireRole.jsx`, `src/pages/LoginPage.jsx`, `src/portal/PortalLayout.jsx`, `src/App.jsx`
- Test: `src/auth/RequireRole.test.jsx`, `src/pages/LoginPage.test.jsx`

**Interfaces:**
- Produces:
  - `profile` includes `must_change_password` and `active`. `useAuth()` adds `profileError: string|null` and `refreshProfile()`.
  - `RequireRole`:
    - (a) a `profileError` shows `We could not load your account: <msg>` with a Retry button (deferred fix);
    - (b) `must_change_password` redirects any portal route except `/portal/account` to `/portal/account`;
    - (c) a role not in `roles` on an admin-only route shows `This page is for administrators.`
  - `LoginPage` redirect keeps `from.search` and `from.hash` (deferred fix).
  - The sidebar shows an **Admin** section (Users, System Settings) only for admins. Reports, Activity History and Account Settings become real links.

- [ ] **Step 1: Failing tests** for (a), (b) and (c), the admin-only sidebar visibility, and login keeping `?x=1#y`.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement. **Step 4:** Run the full suite. Expected: PASS. **Step 5:** Commit `feat: forced password change, admin-only routes, auth error state`.

### Task 4: Account Settings

**Files:** Create `src/portal/pages/AccountPage.jsx`. Test `src/portal/pages/AccountPage.test.jsx`.

**Interfaces:**
- Consumes: `useAuth`, `supabase.auth.updateUser`, and portal-service `updateMyName(name)` (`profiles` update of `full_name`) and `clearPasswordChangeFlag()` (RPC).
- Shows the exact forced-change notice when `must_change_password` is set.
- The password form has `New password` and `Confirm new password`, minimum 8 characters, and they must match (`Passwords do not match.`). On success it calls `clearPasswordChangeFlag()` then `refreshProfile()`, and shows `Password updated.`
- The name form shows `Name saved.`

- [ ] **Step 1: Failing tests:** the notice; mismatch and short-password messages; the success order (updateUser, then clear flag, then refresh); name save. **Steps 2–5:** run FAIL → implement → full suite PASS → commit `feat: account settings with password change`.

### Task 5: Users and System Settings (admin)

**Files:** Create `src/portal/pages/admin/UsersPage.jsx`, `src/portal/components/CreateUserDialog.jsx`, `src/portal/pages/admin/SettingsPage.jsx`. Tests: `UsersPage.test.jsx`, `CreateUserDialog.test.jsx`, `SettingsPage.test.jsx`.

**Interfaces:**
- Consumes:
  - admin-service `listUsers()` (RPC `list_users`), `setUserRole(id, role)` (`set_user_role`), `setUserActive(id, active)` (`set_user_active`), `createUser(...)`;
  - portal-service `getSetting(key)` and `setShowDemoData(bool)`.
- **Users page:**
  - Table: name, email, role (select), active (toggle), last sign-in, and a `Must change password` tag.
  - The current admin's own role select and active toggle are disabled, with the title `You can't change your own access.`
  - A `New account` button opens `CreateUserDialog`.
- **`CreateUserDialog`:**
  - Fields `Full name`, `Email`, `Role`, `Temporary password`, plus a `Generate` button (12 random characters).
  - Client checks mirror the server messages, and server errors are shown in an alert.
  - On success it shows `Account created. Give <email> the temporary password; they must change it at first sign-in.`
- **Settings page:** the switch `Show demonstration data on the public map`, with a short explanation and the current state.

- [ ] **Step 1: Failing tests:**
  - own-row controls disabled;
  - role change calls `setUserRole`;
  - the dialog validates, submits, and shows the success text and a 409 message;
  - the settings toggle calls `setShowDemoData(true)`.
- **Steps 2–5:** FAIL → implement → PASS → commit `feat: users and system settings pages`.

### Task 6: Reports

**Files:** Create `src/portal/pages/ReportsPage.jsx`, `src/portal/components/BarChart.jsx`, `src/lib/csv.js`. Tests: `src/lib/csv.test.js`, `src/portal/pages/ReportsPage.test.jsx`.

**Interfaces:**
- Consumes: portal-service `getReportData({ includeDemo })`. It queries datasets with plantation_areas (area, barangay name, is_demo) and returns:
  - `{ byBarangay: [{ barangay, area_ha, records }], byStatus: {…}, datasets: [{ name, status, source, features, area_ha, submitted_at, reviewed_at, is_demo }], hasDemo }`;
  - only APPROVED plantations count toward `byBarangay`;
  - demo rows are excluded unless `includeDemo` is set.
- `toCSV(rows, columns: [{ key, label }]) → string`: RFC 4180 quoting, CRLF line endings.
- `downloadCSV(filename, csv)`: Blob + `<a download>`.
- `BarChart({ data: [{ label, value }], unit })`: an accessible SVG. It has `role="img"` with an aria-label summary, horizontal bars, value labels, and no colour-only meaning.
- **Page sections:**
  - Area by barangay (chart + table + CSV);
  - Datasets by status (table + CSV);
  - Datasets (table + CSV);
  - Accuracy assessment (exact empty-state text).

  The `Include demonstration data` checkbox is off by default. When it's on and demo data exists, a `<DemoDataBadge />` is shown.

- [ ] **Step 1: Failing tests:**
  - CSV quoting of commas, quotes and newlines;
  - the zero-data empty state (no chart) while the CSV button still produces a header row;
  - the toggle refetches with `includeDemo: true` and shows the badge;
  - the accuracy text.
- **Steps 2–5:** FAIL → implement → PASS → commit `feat: reports with CSV export`.

### Task 7: Activity History

**Files:** Create `src/portal/pages/ActivityPage.jsx`. Test `ActivityPage.test.jsx`.

**Interfaces:**
- Consumes: portal-service `getActivity({ limit: 50, offset, action })`.
- Shows a list (time, actor, readable action text, link to the dataset where relevant) and an action filter select.
- Pagination uses `Newer` / `Older`; Older is disabled when fewer than 50 rows come back.
- Readable action text:
  - `dataset.created` gives "uploaded “<name>”";
  - `dataset.approved` with self_review gives "approved (self-approved)".

- [ ] **Step 1: Failing tests:** readable lines; the filter refetches; Older pagination offset 50. **Steps 2–5** → commit `feat: activity history`.

### Task 8: My submissions (fix & resubmit) + deferred UI/data fixes

**Files:** Create `src/portal/pages/SubmissionsPage.jsx`, `src/portal/components/EditPlantationDialog.jsx`. Modify `src/portal/components/RejectDialog.jsx`, `src/services/portal-service.js`, `src/lib/upload/validate.js`, `src/services/adapters/supabase-adapter.js`. Tests alongside.

**Interfaces:**
- **Submissions page** (`/portal/submissions`, sidebar "My submissions"):
  - Uses `listMySubmissions()`. Each dataset shows its status and rejection reason.
  - `Edit records` opens the feature table with an Edit button per row (`EditPlantationDialog`, which calls `updatePlantation`).
  - `Resubmit` calls `submitDataset`.
  - Empty state: `You have no draft or rejected submissions.`
- **Deferred fixes:**
  - (1) `RejectDialog` resets the reason when reopened;
  - (2) `listDatasets` sorts `approval_history` by `decided_at` before taking the latest `self_review`;
  - (3) `toRpcFeatures` puts resolved fields **after** the extra columns, so a file can't override them, and reads `remarks` case-insensitively;
  - (4) the validator gives `Coordinates are outside the Philippines.` for valid lon/lat that lies outside the PH box (projected coordinates keep their message);
  - (5) `listPlantationRecords` and the supabase adapter page through results with `.range()` in 1000-row pages until a short page.

- [ ] **Step 1: Failing tests** for each deferred fix, the edit-dialog save, resubmit, and the empty state. **Steps 2–5** → commit `feat: fix and resubmit rejected data; deferred review fixes`.

### Task 9: README, verification, walkthrough

- [ ] **Step 1:** Run the full Vitest suite, lint and build, plus every pgTAP file. Expected: all pass. Run `get_advisors`. Expected: no ERROR.
- [ ] **Step 2:** Update the README:
  - "Managing accounts" (in-portal creation, forced change, roles, deactivation);
  - **turn off "Allow new users to sign up"** (Authentication → Sign In / Providers), which is a deferred fix;
  - Reports/Activity/Submissions;
  - the System Settings switch replaces the SQL line.
- [ ] **Step 3: Student walkthrough.** Claude never types passwords. The student:
  - creates an Agriculturist from **Users → New account** (email a test address they control);
  - signs in as that user in a private window, sees the forced change, and sets a password;
  - as the Agriculturist, uploads `demo-invalid` → fixes it → uploads `demo-plantations`;
  - as Admin, rejects it with a reason;
  - as the Agriculturist, sees it in **My submissions**, edits a remark, and resubmits;
  - as Admin, approves it;
  - checks Reports, Activity History and the System Settings switch.

  Claude watches with `read_page`/`get_page_text` and fixes failures test-first.
- [ ] **Step 4:** Commit `docs: account management and reporting guide`.
