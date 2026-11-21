# Variety on the Map (Database Data) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Public map shows the banana variety for database records (real and demo) in supabase mode.

**Architecture:** One migration adds `variety` (from `attributes`) to `get_public_plantations()` + view; demo upload files gain `variety`; one data migration fills variety for existing demo records only. Map code unchanged.

**Tech Stack:** Supabase Postgres + pgTAP (via MCP execute_sql/apply_migration), Node generator script, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-21-variety-on-map-design.md`

## Global Constraints
- Varieties exactly: `Lakatan`, `Saba (Cardaba)`, `Latundan`, `Cavendish`.
- Public feed must still NOT expose `attributes`; same filters (approved, published, demo toggle); grants `select` on view and `execute` on function to `anon, authenticated` only (revoke from public).
- Backfill touches only `datasets.is_demo = true` rows with blank variety.
- Demo map: U01 Lakatan, U02 Saba (Cardaba), U03 Latundan, B01 Cavendish, B02 Lakatan, B03 Saba (Cardaba), B04 Latundan.

## Review Focus
1. A blank or missing variety comes back as null (map shows grey), not "" (pgTAP).
2. Real records are never altered by the backfill (pgTAP counts real attributes before/after inside the test transaction).
3. Re-running the backfill is harmless (only blank varieties updated).
4. Existing rls tests still pass after the function is recreated (run `rls.test.sql`).
5. Shapefile column name `variety` survives the 10-char DBF limit and parses back (demo-uploads test).

---

### Task 1: Public feed returns variety
**Files:** Create `supabase/migrations/20261121010000_public_variety.sql`, `supabase/tests/public_variety.test.sql`
- [ ] **Step 1: Test** (pgTAP, rollback): `has_column('public','public_plantations','variety')`; `hasnt_column(... 'attributes')`; insert an approved published non-demo test dataset/area (code `T-VAR-1`, attributes `{"variety":"Lakatan"}`) and one with `{}` (`T-VAR-2`) and one with `{"variety":""}` (`T-VAR-3`) as in `rls.test.sql`; as anon: variety for T-VAR-1 = `Lakatan`, T-VAR-2 and T-VAR-3 null.
- [ ] **Step 2: Run** via execute_sql → FAIL (no column).
- [ ] **Step 3: Migration:** drop view, drop + recreate function with extra `variety text` = `nullif(p.attributes->>'variety','')` (last column), recreate view `security_invoker`, revoke execute from public, grant execute to anon, authenticated, grant select on view to anon, authenticated. Apply with apply_migration.
- [ ] **Step 4: Run** the new test + `rls.test.sql` → all ok.
- [ ] **Step 5: Commit** `feat: public map feed includes banana variety`.

### Task 2: Demo files carry variety
**Files:** Modify `scripts/generate-demo-uploads.mjs`, regenerate `public/demo-uploads/*`, test `src/lib/upload/demo-uploads.test.js`
- [ ] **Step 1: Test:** every demo file (geojson, csv, kml, kmz, shp zip, batch2) parses with each feature's `variety` in the 4 names, and codes map per Global Constraints.
- [ ] **Step 2: Run** `npx vitest run src/lib/upload/demo-uploads.test.js` → FAIL.
- [ ] **Step 3:** add `variety` to feature properties (after `date_collected`, before `remarks`); CSV header gets `variety`; regenerate.
- [ ] **Step 4: Run** → PASS (also `src/portal` upload tests).
- [ ] **Step 5: Commit** `feat: demo upload files include banana variety`.

### Task 3: Backfill existing demo records
**Files:** Create `supabase/migrations/20261121010100_backfill_demo_varieties.sql`, `supabase/tests/backfill_demo_varieties.test.sql`
- [ ] **Step 1: Test** (rollback): after running the backfill statement inside the test, every approved demo area with codes DEMO-U01..U03/DEMO-B01..B04 has the mapped variety; a real test area with blank variety stays blank; a demo area that already had a variety keeps it.
- [ ] **Step 2: Run** → FAIL before migration.
- [ ] **Step 3: Migration:** `update plantation_areas p set attributes = coalesce(p.attributes,'{}') || jsonb_build_object('variety', m.v) from (values …) m(code,v), datasets d where d.id = p.dataset_id and d.is_demo and p.plantation_code = m.code and coalesce(p.attributes->>'variety','') = ''`. Apply.
- [ ] **Step 4: Run** test → ok; query public feed: no demo row among those codes with null variety.
- [ ] **Step 5: Commit** `feat: give existing demo records a banana variety`.

### Task 4: Verify
- [ ] Full Vitest suite, lint, build; pgTAP all files; advisors (no new ERROR).
- [ ] Browser (supabase mode): Cansiwang field blue (Cavendish), Cabantian green (Lakatan), demo DEMO-U02 coloured; legend unchanged.
- [ ] README: variety note updated (database data now coloured). Commit.
