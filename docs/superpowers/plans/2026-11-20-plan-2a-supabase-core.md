# Plan 2a — Supabase Core Workflow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the real data path work end to end. An Agriculturist or Admin logs in, uploads a plantation file, sees it validated and previewed, and submits it. A reviewer approves or rejects it, and approved data appears on the public map in `supabase` mode.

**Architecture:**
- **Database (Supabase Postgres + PostGIS):**
  - Holds all rules. RLS is on every table.
  - Workflow transitions happen only through `SECURITY DEFINER` functions that check the caller's role.
  - The public reads one view.
- **Frontend:**
  - Uses `@supabase/supabase-js` with the publishable key only.
  - `supabase-adapter.js` implements the same interface as the mock adapter.
  - A new `portal-service.js` holds the authenticated calls.
  - Upload parsing and validation are pure modules, unit-tested.
- **Migrations:** applied with the Supabase MCP `apply_migration` and saved verbatim under `supabase/migrations/`.

**Tech Stack:**
- Plan 1 stack, plus:
  - `@supabase/supabase-js` 2.x (client);
  - `papaparse` (CSV), `wellknown` (WKT → GeoJSON);
  - `shpjs` (zipped Shapefile, reprojects with `.prj`), `@tmcw/togeojson` (KML), `jszip` (KMZ).
- PostGIS 3.3 and pgTAP 1.3 in the database.

**Spec:**
- `docs/superpowers/specs/2026-11-20-plan-2a-supabase-core-design.md`, the decisions for 2a.
- Parent `docs/superpowers/specs/2026-11-19-banana-plantation-mapping-design.md` §6, the full backend design.

## Global Constraints

- **Supabase project:**
  - ref `fvxrteowgausifbideif`;
  - URL `https://fvxrteowgausifbideif.supabase.co`;
  - all DDL through `apply_migration`, with the same SQL saved to `supabase/migrations/<YYYYMMDDHHMMSS>_<name>.sql`.
- **Keys:**
  - The frontend uses only the publishable/anon key, via `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local`. `.env.local` stays git-ignored.
  - **No service-role key anywhere** in the repo or in `VITE_*` variables.
- **Statuses:** exactly `MOCK`, `DRAFT`, `PENDING`, `APPROVED`, `REJECTED`, `ARCHIVED`.
- **Roles:** `profiles.role` is in (`agriculturist`, `admin`) or NULL. NULL means no portal access.
- **Who can review:** either role may approve or reject. Self-approval is allowed and recorded (`approval_history.self_review`). A rejection needs a non-blank reason, checked in the UI **and** the DB.
- **Public read:**
  - `anon` reads only `public_plantations`: APPROVED, `is_published`, and (`is_demo = false` OR `app_settings.show_demo_data = true`).
  - It never sees the `attributes` column.
- **Approved rows are read-only.** Approving a revision archives and unpublishes the revised dataset in the same transaction.
- **Plan 1 must keep working:** mock mode stays the default, works offline, and all 59 existing tests still pass.
- **Demo labelling:** demo upload files and any `is_demo` rows show `<DemoDataBadge />`, the same as Plan 1.
- **Credentials:**
  - Never type passwords or create real accounts in the browser.
  - The student creates auth users in the Supabase dashboard.
  - DB tests create throwaway `auth.users` rows inside a transaction that ends with `ROLLBACK`.
- **Commits:** each task ends with a commit whose message ends `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **A logged-in user with no role yet** (account created, role not assigned) gets `Your account is waiting for an administrator to assign a role.` They see no portal data, and the DB returns nothing to them. *(Task 3 UI test + Task 2 pgTAP test.)*
2. **An upload with some valid and some invalid features:**
   - Every bad row is listed with its row number and reason, and Submit stays disabled.
   - Nothing is silently dropped or partly saved; the insert RPC is all-or-nothing.

   *(Task 5 validator test + Task 2 pgTAP test.)*
3. **A Shapefile or GeoJSON in projected coordinates** (e.g. UTM 51N from QGIS, without a usable `.prj`) is rejected with `Coordinates don't look like longitude/latitude (EPSG:4326). Re-export from QGIS as EPSG:4326.` *(Task 5 test.)*
4. **Reloading a portal page while logged in** keeps the session. When logged out, a portal URL redirects to `/login` and returns to that page after login. *(Task 3 test.)*
5. **Rejecting with a blank or whitespace-only reason** is blocked in the dialog and raises an error in `review_dataset`. *(Task 7 UI test + Task 2 pgTAP test.)*

---

### Task 1: Schema migration (tables, PostGIS, boundary seed)

**Files:**
- Create: `supabase/migrations/20261120010000_core_schema.sql`, `supabase/migrations/20261120010100_seed_boundaries.sql`, `scripts/build-boundary-seed.mjs`
- Test: `supabase/tests/schema.test.sql` (pgTAP)

**Interfaces:**
- Produces these tables in `public`:
  - `profiles(id uuid pk → auth.users on delete cascade, full_name text, role text check in ('agriculturist','admin') null, active bool default true, created_at, updated_at)`
  - `study_areas(id uuid pk, name text unique, geom geometry(MultiPolygon,4326) not null, source text, license text)`
  - `barangays(id uuid pk, psgc_code text unique not null, name text not null, study_area_id uuid fk, geom geometry(MultiPolygon,4326) not null, source text)`
  - `data_sources(id uuid pk, name text unique, type text check in ('mao_survey','sentinel2_classification','field_gps','demo','other'), description, citation)`
  - `datasets(id uuid pk, name text not null, data_source_id fk, original_file_path text, file_format text check in ('geojson','csv','shp_zip','kml','kmz'), status text not null default 'DRAFT' check in statuses, revision_of uuid fk datasets, uploaded_by uuid fk profiles, submitted_at, reviewed_by uuid fk profiles, reviewed_at, review_reason text, is_published bool default false, is_demo bool default false, created_at, updated_at)`
  - `plantation_areas(id uuid pk, plantation_code text not null, dataset_id uuid fk on delete cascade, barangay_id uuid fk not null, area_ha numeric(10,2) check (area_ha > 0), geom geometry(MultiPolygon,4326) not null check (ST_IsValid(geom)), date_collected date not null, status text not null, is_demo bool default false, remarks text, attributes jsonb default '{}', created_by, updated_by, created_at, updated_at, unique(dataset_id, plantation_code))`
  - `approval_history(id uuid pk, dataset_id fk, decision text check in ('APPROVED','REJECTED'), reason text, decided_by fk profiles, self_review bool not null, decided_at timestamptz default now())`
  - `activity_logs(id bigserial pk, actor uuid, action text not null, entity_type text, entity_id uuid, details jsonb, created_at timestamptz default now())`
  - `app_settings(key text pk, value jsonb not null)`, seeded with `('show_demo_data', 'false')`.
- Indexes:
  - GiST on every `geom`;
  - btree on `plantation_areas(dataset_id)`, `plantation_areas(status)`, `datasets(status)`.
- Triggers:
  - `handle_new_user()`, AFTER INSERT on `auth.users`, inserts `profiles(id, full_name from raw_user_meta_data)` with `role = NULL`;
  - `set_updated_at()` on tables with `updated_at`.
- Seed data:
  - `study_areas` gets 1 row named `Guindulman`;
  - `barangays` gets 19 rows, from `public/data/boundaries/*.geojson`, with `source` set to `NAMRIA / PSA via OCHA HDX (CC BY-IGO)`;
  - `data_sources` gets the rows `MAO field survey`, `Sentinel-2 classification`, `Field GPS`, `Demonstration data`.

- [ ] **Step 1:** In one `apply_migration` call named `enable_pgtap`, run `create extension if not exists postgis with schema extensions;` and `create extension if not exists pgtap with schema extensions;`. Save the SQL as part of the core schema file's header.
- [ ] **Step 2: Failing test.** In `supabase/tests/schema.test.sql`, write a `begin; select plan(N); … select * from finish(); rollback;` script. It asserts:
  - `has_table` for each of the 9 tables;
  - `col_type_is('plantation_areas','geom','geometry(MultiPolygon,4326)')`;
  - `col_is_null('profiles','role')`;
  - `results_eq('select count(*)::int from barangays', array[19])`;
  - `results_eq('select value from app_settings where key=''show_demo_data''', $$values ('false'::jsonb)$$)`;
  - `throws_ok` on inserting a self-intersecting bow-tie polygon into `plantation_areas`.
- [ ] **Step 3:** Run it with `execute_sql`, passing the file contents. Expected: errors or failures (tables missing).
- [ ] **Step 4: Write the migrations.**
  - `scripts/build-boundary-seed.mjs` writes `20261120010100_seed_boundaries.sql`, with `insert … values (…, ST_Multi(ST_SetSRID(ST_GeomFromGeoJSON('<geom>'),4326)))` per feature.
  - Apply both migrations with `apply_migration` (`core_schema`, `seed_boundaries`).
- [ ] **Step 5:** Re-run the test. Expected: every line `ok`, and `finish()` reports no failures.
- [ ] **Step 6:** Run `get_advisors` (security). Expected: the only findings are "RLS disabled" on the new tables, which Task 2 fixes. Note them in the ledger.
- [ ] **Step 7:** Commit with message `feat(db): core schema with PostGIS and official boundary seed`.

### Task 2: Security: RLS, workflow functions, public view, storage

**Files:**
- Create: `supabase/migrations/20261120020000_security.sql`, `supabase/migrations/20261120020100_storage.sql`
- Test: `supabase/tests/rls.test.sql` (pgTAP)

**Interfaces:**
- Produces these helpers (SQL, `stable`, `security definer`, `set search_path = public`):
  - `app_role() returns text`, the caller's role or NULL;
  - `is_portal_user() returns boolean`.
- Produces these RPCs (`security definer`; each raises `insufficient_privilege` unless `is_portal_user()`):
  - `create_dataset(p_name text, p_data_source_id uuid, p_file_format text, p_original_file_path text, p_features jsonb, p_revision_of uuid default null) returns uuid`:
    - `p_features` is a GeoJSON FeatureCollection whose properties are `{plantation_code, barangay_psgc, date_collected, remarks?, ...extra}`. The extra properties go into `attributes`.
    - All-or-nothing. It raises with a `detail` naming the first bad feature index if a geometry is invalid or not `ST_Within` the Guindulman study area, or if a barangay code is unknown.
    - It computes `area_ha = round(ST_Area(geom::geography)/10000, 2)`.
    - It inserts with status `DRAFT`.
  - `submit_dataset(p_id uuid) returns void`. DRAFT or REJECTED → PENDING. Only the uploader or an admin may call it.
  - `review_dataset(p_id uuid, p_decision text, p_reason text default null) returns void`:
    - PENDING → APPROVED or REJECTED.
    - A blank reason when rejecting raises `Rejection needs a reason`.
    - On approve: sets `is_published = true`; if `revision_of` is set, the revised dataset goes to ARCHIVED and is unpublished.
    - Mirrors the status onto the dataset's `plantation_areas`.
    - Writes `approval_history` with `self_review = (uploaded_by = auth.uid())` and an `activity_logs` row.
  - `set_published(p_id uuid, p_published boolean) returns void`. APPROVED datasets only. Logged.
  - `set_user_role(p_user uuid, p_role text) returns void`. Admin only. Logged.
- RLS policies:
  - `profiles`: a user selects their own row; a portal user selects all; there is no client update of `role` (column privilege `revoke update (role) on profiles from authenticated`).
  - `datasets` and `plantation_areas`: portal users select all; portal users update only rows whose status is DRAFT or REJECTED; inserts go only through the RPC (no insert policy).
  - `approval_history` and `activity_logs`: portal users select; no client writes.
  - `barangays`, `study_areas`, `data_sources`: `anon` and `authenticated` select.
  - `app_settings`: everyone selects; only admins update.
- Produces the view `public_plantations` (`security_invoker = false`, owned by postgres, granted select to `anon, authenticated`). Columns: `id, plantation_code, barangay, barangay_psgc, area_ha, date_collected, status, is_demo, source, geojson (ST_AsGeoJSON(geom)::jsonb)`, filtered per Global Constraints.
- Storage:
  - bucket `uploads`, `public = false`;
  - insert policy: `is_portal_user()` and the path's first folder equals `auth.uid()::text`;
  - select policy: `is_portal_user()`.

- [ ] **Step 1: Failing test.** Write `supabase/tests/rls.test.sql`, a pgTAP script that runs inside `begin … rollback`.
  - **Setup:**
    - Create 3 throwaway `auth.users` rows: agri, admin, and norole.
    - Set their roles directly as `postgres`.
    - Switch identity with `set local role authenticated; select set_config('request.jwt.claims', json_build_object('sub', <uid>, 'role','authenticated')::text, true);`, and use `set local role anon` for anon.
  - **Assertions, one per Global Constraint:**
    - (a) anon: `select count(*) from datasets` = 0 and `public_plantations` shows only APPROVED+published;
    - (b) norole: `create_dataset` raises `insufficient_privilege` and `select count(*) from datasets` = 0;
    - (c) agri: `update profiles set role='admin' where id=auth.uid()` raises;
    - (d) agri: `create_dataset` with 1 valid feature then `submit_dataset` leaves the dataset PENDING;
    - (e) the same agri can call `review_dataset(id,'APPROVED')` and `approval_history.self_review` is true;
    - (f) `review_dataset(id,'REJECTED','   ')` raises `Rejection needs a reason`;
    - (g) `create_dataset` with one valid and one out-of-boundary feature raises, and no rows are left behind;
    - (h) an approved row cannot be updated by agri (0 rows affected);
    - (i) approving a revision sets the original to ARCHIVED and `is_published = false`;
    - (j) with `show_demo_data = false`, an approved `is_demo` dataset is hidden from `public_plantations`, and with `true` it is shown;
    - (k) anon cannot select `attributes`, because `public_plantations` has no such column (`hasnt_column`).
- [ ] **Step 2:** Run it via `execute_sql`. Expected: failures (the functions don't exist).
- [ ] **Step 3:** Write and apply both migrations (`security`, `storage`). Save the files.
- [ ] **Step 4:** Re-run `rls.test.sql`, then `schema.test.sql`. Expected: all `ok`.
- [ ] **Step 5:** Run `get_advisors` (security and performance). Expected: no ERROR-level findings. Fix any WARN about mutable `search_path` or RLS gaps, then re-run the tests.
- [ ] **Step 6:** Commit with message `feat(db): RLS, approval workflow functions, public view, private uploads bucket`.

### Task 3: Supabase client, auth, and the protected portal shell

**Files:**
- Create:
  - `src/lib/supabase.js`, `src/auth/AuthProvider.jsx`, `src/auth/useAuth.js`, `src/auth/RequireRole.jsx`;
  - `src/pages/LoginPage.jsx`;
  - `src/portal/PortalLayout.jsx`, `src/portal/PortalLayout.css`, `src/portal/pages/OverviewPage.jsx` (stub).
- Modify: `src/App.jsx` (routes `/login` and `/portal/*`), `src/components/layout/SiteHeader.jsx` (a "Portal" link only when logged in), `.env.example`
- Test: `src/auth/RequireRole.test.jsx`, `src/pages/LoginPage.test.jsx`

**Interfaces:**
- Produces:
  - `getSupabase(): SupabaseClient | null`. Returns null when `VITE_SUPABASE_URL` or the key is missing; it never throws at import.
  - `useAuth()` returns `{ status: 'loading'|'signedOut'|'signedIn', user, profile: { id, full_name, role } | null, signIn(email, password) → Promise<{error?: string}>, signOut() }`.
  - `<RequireRole roles={['agriculturist','admin']}>` behaves like this:
    - `loading` shows a spinner;
    - `signedOut` gives `<Navigate to="/login" state={{ from: location }} replace />`;
    - signed in with `role == null` shows `Your account is waiting for an administrator to assign a role.` and a Sign out button;
    - otherwise it renders its children.
- Login copy:
  - heading `Portal sign in`, fields `Email` and `Password` (visible labels);
  - errors shown under the form;
  - with no Supabase config: `The portal needs Supabase settings. See README › Supabase setup.`
- After login it navigates to `location.state.from` or `/portal`.
- Portal layout: a sidebar with the links Overview, Upload Data, Verification, Plantation Records, then 2b items (Reports, Activity History, Settings) shown disabled with "Coming soon"; the user's name and role; a Sign out button.

- [ ] **Step 1: Failing tests** (auth mocked via a test `AuthContext` provider):
  - `RequireRole` redirects signed-out users to `/login`, carrying `from`;
  - it shows the waiting message for `role: null`;
  - it renders its children for `agriculturist`;
  - `LoginPage` shows the "needs Supabase settings" message when `getSupabase()` returns null;
  - on successful `signIn` it navigates to the `from` path;
  - it shows `Invalid login credentials` from a returned error.
- [ ] **Step 2:** Run `npx vitest run src/auth src/pages/LoginPage`. Expected: FAIL.
- [ ] **Step 3:** Install `@supabase/supabase-js`.
- [ ] **Step 4:** Implement.
  - `AuthProvider` uses `supabase.auth.getSession()` plus `onAuthStateChange`, and loads `profiles` by `auth.uid()`. The session persists in localStorage (the default), which covers Review Focus #4.
  - Write `.env.local` with the URL and the publishable key from `get_publishable_keys`. Never commit it.
- [ ] **Step 5:** Run `npx vitest run`. Expected: all tests pass (59 old + new). Run `npm run lint`. Expected: clean.
- [ ] **Step 6:** Commit with message `feat: Supabase auth, login page, role-protected portal shell`.

### Task 4: Supabase adapter + portal service

**Files:**
- Modify: `src/services/adapters/supabase-adapter.js`, `src/services/data-source-service.test.js`
- Create: `src/services/portal-service.js`
- Test: `src/services/supabase-adapter.test.js`, `src/services/portal-service.test.js`

**Interfaces:**
- Consumes: `getSupabase()`.
- `supabaseAdapter`:
  - `getBoundaries()`: same static files as mock mode (the boundaries are official and identical).
  - `getPublicPlantations()`: selects from `public_plantations` and maps each row to a Feature with `geometry = row.geojson` and the remaining columns as properties (the same property names as the mock features).
  - `getSummaryStats()`: computed from those rows as `{ is_demo: rows.some(r => r.is_demo), total_area_ha, record_count, barangay_count, by_barangay }`.
- `portal-service.js`:
  - `listDataSources()`;
  - `uploadOriginalFile(file, datasetTempId) → path`;
  - `createDataset({ name, dataSourceId, fileFormat, originalFilePath, features, revisionOf }) → id`;
  - `submitDataset(id)`;
  - `reviewDataset(id, decision, reason)`;
  - `listDatasets({ status? }) → [{ id, name, status, uploaded_by_name, submitted_at, feature_count, total_area_ha, self_review? }]`;
  - `getDatasetFeatures(id) → FeatureCollection`;
  - `listPlantationRecords({ status? })`;
  - `getPortalStats() → { byStatus: {PENDING, APPROVED, REJECTED, DRAFT}, approvedAreaHa, approvedRecords, barangaysRepresented, hasDemo }`.

  Every function throws `Error(<message from Supabase>)` on error. Surface Supabase's message as-is; don't swallow it.
- Remove the old test that expected `Supabase mode is not set up yet (Plan 2).`. Replace it with an adapter test that uses an injected fake client.

- [ ] **Step 1: Failing tests** with a fake client (`from().select().eq()` chain stubs and `rpc()` stub):
  - the adapter maps a `public_plantations` row to a Feature with `properties.plantation_code` and `geometry.type === 'MultiPolygon'`;
  - stats sum the areas;
  - `reviewDataset(id,'REJECTED','')` rejects **before** calling the RPC with `Rejection needs a reason`;
  - an RPC error message is re-thrown unchanged;
  - `createDataset` calls `rpc('create_dataset', { p_name, p_data_source_id, p_file_format, p_original_file_path, p_features, p_revision_of })`.
- [ ] **Step 2:** Run `npx vitest run src/services`. Expected: FAIL.
- [ ] **Step 3:** Implement. Allow client injection by giving each function an optional last parameter `client = getSupabase()`.
- [ ] **Step 4:** Run `npx vitest run`. Expected: all tests pass.
- [ ] **Step 5:** Commit with message `feat: Supabase adapter and portal service`.

### Task 5: Upload parsers and validator

**Files:**
- Create: `src/lib/upload/parse.js`, `src/lib/upload/validate.js`
- Test: `src/lib/upload/parse.test.js`, `src/lib/upload/validate.test.js`, `src/lib/upload/fixtures/` (tiny test files)

**Interfaces:**
- `parseUpload(file: File) → Promise<{ format: 'geojson'|'csv'|'shp_zip'|'kml'|'kmz', features: Feature[] }>`:
  - The format comes from the extension: `.geojson`/`.json`, `.csv`, `.zip`, `.kml`, `.kmz`. Anything else throws `Unsupported file type ".xyz". Use GeoJSON, CSV, zipped Shapefile, KML or KMZ.`
  - **CSV:** needs a `wkt` column holding POLYGON or MULTIPOLYGON. With only `latitude`/`longitude`, it throws `CSV rows with only latitude/longitude are points and cannot define plantation areas. Add a "wkt" polygon column.` Any other CSV throws `CSV needs a "wkt" column with polygon geometry.`
  - A zip with no `.shp` throws `The ZIP does not contain a Shapefile (.shp).`
- `validateFeatures(features, { barangays: FC, municipality: FC }) → { rows: [{ index, feature, errors: string[], warnings: string[] }], validCount, errorCount }`. Rules, with the message for each:
  - **Coordinates:** any coordinate outside lon [-180,180] or lat [-90,90], or the whole bbox far from the Philippines (lon outside 116–127, lat outside 4–21), gives `Coordinates don't look like longitude/latitude (EPSG:4326). Re-export from QGIS as EPSG:4326.`
  - **Geometry type:** anything other than Polygon/MultiPolygon gives `Geometry must be a polygon (found Point).`
  - **Validity:** a failing `booleanValid` gives `Polygon is invalid (e.g. it crosses itself).`
  - **Boundary:** a polygon not within the municipality gives `Polygon is outside the Guindulman boundary.`
  - **Barangay:** a missing `barangay` gives `Missing "barangay".`. An unknown one (case-insensitive, with the "(Pob.)" alias as in `searchMap`) gives `Unknown barangay "X".`
  - **Date:** a missing or non-ISO `date_collected` gives `Missing or invalid "date_collected" (use YYYY-MM-DD).`
  - **Area check:** if `area_ha` is given and differs more than 10% from `turf.area/10000`, it adds the warning `Stated area X ha differs from mapped area Y ha.`
  - **Code:** `plantation_code` is generated as `P-001`… when missing (warning `Plantation code generated: P-001`). Duplicates in the file give `Duplicate plantation_code "X".`
- `toRpcFeatures(rows, barangays) → FeatureCollection`. Only callable when `errorCount === 0`; throws otherwise. It maps barangay names to `barangay_psgc`.

- [ ] **Step 1: Failing tests.**
  - One test per parser using fixtures: GeoJSON 2 polygons, CSV with WKT, CSV lat/lng-only (expects the exact error), KML 1 polygon, KMZ, zip Shapefile (build it in the test with `shp-write`-style bytes, or ship a tiny real fixture zip in `fixtures/`), and a `.txt` (unsupported).
  - One validator test per rule, with exact messages. Include a UTM-coordinate polygon around (600000, 1050000) for Review Focus #3, and a mixed file of 2 valid + 1 invalid for Review Focus #2: `errorCount = 1` and `toRpcFeatures` throws.
- [ ] **Step 2:** Run `npx vitest run src/lib/upload`. Expected: FAIL.
- [ ] **Step 3:** Install `papaparse wellknown shpjs @tmcw/togeojson jszip`. Implement.
- [ ] **Step 4:** Run `npx vitest run` and `npm run lint`. Expected: all tests pass, lint clean.
- [ ] **Step 5:** Commit with message `feat: upload parsers and validator for GeoJSON, CSV (WKT), Shapefile ZIP, KML, KMZ`.

### Task 6: Upload page + demo upload files

**Files:**
- Create: `src/portal/pages/UploadPage.jsx`, `src/portal/components/PreviewMap.jsx`, `src/portal/components/ValidationTable.jsx`, `scripts/generate-demo-uploads.mjs`, `public/demo-uploads/*`
- Test: `src/portal/pages/UploadPage.test.jsx`

**Interfaces:**
- Consumes: `parseUpload`, `validateFeatures`, `toRpcFeatures`, `getBoundaries`, `listDataSources`, `uploadOriginalFile`, `createDataset`, `submitDataset`.
- Page flow:
  1. File picker with the label `Choose a plantation file`, and the accepted formats listed.
  2. Parse and validate.
  3. Show the `PreviewMap` (MapLibre, boundaries plus uploaded polygons; red outline for rows with errors) and the `ValidationTable` (row #, code, barangay, area, date, errors and warnings).
  4. Fields: `Dataset name` (required) and `Data source` (select).
  5. A single button, `Submit for review`, disabled while `errorCount > 0`, the name is empty, or a request is in flight.
  6. On success, show `Submitted for review` with a link to Verification.
  7. On failure, show the server message in a `role="alert"` box.
- `PreviewMap` reuses `buildMapStyle`, `addDataLayers`-style layers and `setWorkerUrl` from Plan 1. Keep it small: no labels, no search.
- Demo files: `generate-demo-uploads.mjs` writes 6 files to `public/demo-uploads/`, each with `remarks: "DEMO upload file – not actual data"`:
  - `demo-plantations.geojson`, 3 polygons;
  - `demo-plantations.csv`, WKT;
  - `demo-plantations.kml`;
  - `demo-plantations.kmz`;
  - `demo-plantations-shp.zip`;
  - `demo-invalid.geojson`, with 1 out-of-boundary polygon and 1 missing date.

  The polygons come from the same seeded generator approach as Plan 1, inside the official barangays.

- [ ] **Step 1: Failing tests** (services and `parseUpload` mocked):
  - choosing the invalid fixture shows both error messages and `Submit for review` is disabled;
  - choosing a valid fixture plus typing a name enables Submit; clicking calls `uploadOriginalFile`, then `createDataset`, then `submitDataset` in that order, then shows `Submitted for review`;
  - a `createDataset` rejection shows its message in an alert, and the form stays filled.
- [ ] **Step 2:** Run `npx vitest run src/portal/pages/UploadPage`. Expected: FAIL.
- [ ] **Step 3:** Implement the page and the generator. Run `node scripts/generate-demo-uploads.mjs`. Add a parse+validate test that loads each generated file through `parseUpload`/`validateFeatures` and expects `errorCount` 0 for the five valid files and 2 for `demo-invalid.geojson`.
- [ ] **Step 4:** Run `npx vitest run` and `npm run lint`. Expected: all tests pass.
- [ ] **Step 5:** Commit with message `feat: upload page with validation preview and demo upload files`.

### Task 7: Verification, Overview and Plantation Records pages

**Files:**
- Create: `src/portal/pages/VerificationPage.jsx`, `src/portal/components/RejectDialog.jsx`, `src/portal/pages/RecordsPage.jsx`, `src/portal/components/StatusBadge.jsx`
- Modify: `src/portal/pages/OverviewPage.jsx`
- Test: `src/portal/pages/VerificationPage.test.jsx`, `src/portal/components/RejectDialog.test.jsx`, `src/portal/pages/OverviewPage.test.jsx`

**Interfaces:**
- Consumes: `listDatasets`, `getDatasetFeatures`, `reviewDataset`, `listPlantationRecords`, `getPortalStats`, `useAuth`.
- **Verification page:**
  - Lists PENDING datasets: name, uploader, submitted date, feature count, total ha, data source.
  - Selecting one shows `PreviewMap` and its feature table.
  - Buttons `Approve` and `Reject`.
  - When the uploader is the current user, it shows the note `You uploaded this dataset — approving it will be recorded as self-approved.`
  - The list refreshes after a decision.
  - Empty state: `No datasets are waiting for review.`
- **`RejectDialog`:**
  - Uses a native `<dialog>` with the label `Reason for rejection` (required) and the buttons `Confirm rejection` and `Cancel`.
  - `Confirm rejection` stays disabled while `reason.trim() === ''`.
- **Overview page:**
  - Six stat cards: total mapped area (approved, ha), approved records, barangays represented, pending submissions, approved datasets, rejected datasets.
  - When `hasDemo`, a `<DemoDataBadge />` and `Some approved data is demonstration data.`
  - When everything is 0: `No verified data yet. Upload a dataset to begin.`
- **Plantation Records page:**
  - A table of code, barangay, area, date collected, status (`StatusBadge`), dataset and source.
  - A status filter select.
  - Read-only in 2a.
- **`StatusBadge`:** text plus a color per status. Never color alone.

- [ ] **Step 1: Failing tests:**
  - `RejectDialog` keeps Confirm disabled for `"   "` and calls `onConfirm('Overlaps road')` after typing;
  - `VerificationPage` shows the self-approval note when `uploaded_by === user.id`;
  - Approve calls `reviewDataset(id,'APPROVED')` and refreshes;
  - the empty state appears for 0 pending;
  - `OverviewPage` shows the demo badge when `hasDemo`, and the zero-state sentence when all stats are 0.
- [ ] **Step 2:** Run `npx vitest run src/portal`. Expected: FAIL.
- [ ] **Step 3:** Implement. Wire the routes in `PortalLayout`: `/portal` (Overview), `/portal/upload`, `/portal/verification`, `/portal/records`.
- [ ] **Step 4:** Run `npx vitest run` and `npm run lint`. Expected: all tests pass.
- [ ] **Step 5:** Commit with message `feat: verification (approve/reject), overview stats, plantation records`.

### Task 8: End-to-end check in Supabase mode, README, final verification

**Files:**
- Modify: `README.md` (new "Supabase setup" and "Portal" sections; demo checklist adds "open the Supabase dashboard the day before and Restore the project if paused")
- Test: full suite + `supabase/tests/*.sql` + a manual browser walkthrough by the student

- [ ] **Step 1:** Run `npx vitest run`, `npm run lint` and `npm run build`. Expected: all exit 0; paste the summaries. Re-run both pgTAP files via `execute_sql`. Expected: all `ok`.
- [ ] **Step 2:** Run `get_advisors` (security). Expected: no ERROR. List any WARN for the student.
- [ ] **Step 3:** Write the README for a beginner:
  - where the URL and key live (`.env.local`, values from Supabase dashboard › Project Settings › API);
  - **never** use the service_role key;
  - how to create the first account (Authentication › Users › Add user);
  - how to make it Admin: SQL editor, run `update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'YOUR-EMAIL');`;
  - how to add an Agriculturist (create the user, then the admin runs `select set_user_role('<user id>', 'agriculturist');`, or uses the 2b screen later);
  - how to switch `VITE_DATA_MODE=supabase`;
  - how to toggle `show_demo_data`;
  - the free-tier pause note.
- [ ] **Step 4: Student walkthrough.** Ask the student to do these steps themselves (Claude never types passwords):
  1. create an account and make it admin;
  2. set `VITE_DATA_MODE=supabase`;
  3. `npm run dev`, then log in at `/login`;
  4. upload `public/demo-uploads/demo-invalid.geojson` and see the errors;
  5. upload `demo-plantations.geojson` and submit;
  6. approve it in Verification and see the self-approved note;
  7. with `show_demo_data` set to true, see the polygons on `/map`.

  Claude watches via `tabs_context` and `read_page` (no credential entry) and fixes anything that fails, test-first.
- [ ] **Step 5:** Commit with message `docs: Supabase setup and portal guide`.
