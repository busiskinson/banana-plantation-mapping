# Plantation Areas per Barangay + Banana Variety Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Demo data with several plantation areas per barangay, each with a banana variety; the public map colours areas by variety, shows a per-barangay count, and lists areas when a barangay is clicked.

**Architecture:** The mock generator adds `variety` and allows up to 4 areas per barangay. A new pure module `src/components/map/varieties.js` owns the variety list, colours, the MapLibre colour expression and count text; `mapStyle.js`, `MapLegend`, `MapView` labels and `InfoPanel` consume it.

**Tech Stack:** React 19, MapLibre GL 6, Turf 7, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-11-20-plantation-variety-map-design.md`

## Global Constraints
- Varieties, exactly: `Lakatan` `#7FA650`, `Saba (Cardaba)` `#F08A4B`, `Latundan` `#E86FA8`, `Cavendish` `#5DADE2`; missing → label `Not recorded`, colour `#9AA0A6`.
- Count text: 0 → no text; 1 → `1 plantation area`; n ≥ 2 → `n plantation areas`.
- Every demo feature keeps `is_demo: true`, `status: 'MOCK'`, source `Demonstration data – not an actual plantation`.
- Generator stays reproducible (fixed seed); no network, no new dependencies.

## Review Focus
1. Supabase-mode features have no `variety` → grey fill, legend still correct, panel shows `Not recorded` (Task 2 + Task 3 tests).
2. Barangay with 0 areas → label has no count line; panel shows `Plantation areas: 0` and no list (Task 3 test).
3. Labels toggle / zoomed-out hiding must also hide the count (count lives inside the existing `.barangay-label` element — Task 3).
4. Barangay with 4 areas → panel list readable on a phone bottom sheet (manual check in Task 4).
5. Search and click selection still work after regeneration (existing `plantation-service.test.js` updated, not deleted).

---

### Task 1: Demo data with varieties and multiple areas per barangay

**Files:**
- Modify: `scripts/generate-mock.mjs` (COUNT 32, MAX_PER_BARANGAY 4, Lombog first pass gets 2, add `variety`)
- Regenerate: `src/data/mock/plantations.geojson`, `plantation-records.json`, `dashboard-statistics.json`
- Test: `src/data/mock/mock-data.test.js`, `src/services/plantation-service.test.js`

**Interfaces:**
- Produces: each feature's `properties.variety` ∈ the 4 variety names.

- [ ] **Step 1: Update tests** in `mock-data.test.js`: `has 32 features` (and records length 32); new tests:
  - `every feature has a known variety` → `variety` ∈ `['Lakatan','Saba (Cardaba)','Latundan','Cavendish']`
  - `Lombog has at least 2 plantation areas` → count ≥ 2
  - `at least 5 barangays have 2 or more areas, none more than 4`
  - `all 4 varieties appear`
- [ ] **Step 2: Run** `npx vitest run src/data/mock` → FAIL (20 features, no variety).
- [ ] **Step 3: Generator**: COUNT 32, MAX_PER_BARANGAY 4; generation order guarantees Lombog 2 (e.g. seed the `order` with Lombog twice first); pick `variety` with `rand()` from the list; run `node scripts/generate-mock.mjs`.
- [ ] **Step 4: Run** `npx vitest run src/data/mock src/services` → mock tests PASS; fix `plantation-service.test.js` count (32) and any code it searches for, using codes from the new file.
- [ ] **Step 5: Commit** `feat: demo data with banana varieties and several areas per barangay`.

### Task 2: Variety module and colour-by-variety map layers

**Files:**
- Create: `src/components/map/varieties.js`, `src/components/map/varieties.test.js`
- Modify: `src/components/map/mapStyle.js` (plantation fill/outline/points), `src/components/map/mapStyle.test.js`

**Interfaces:**
- Produces:
  - `VARIETIES: Array<{ name: string, color: string }>` (order as Global Constraints)
  - `NOT_RECORDED = { name: 'Not recorded', color: '#9AA0A6' }`
  - `varietyColor(name?: string): string`
  - `varietyColorExpression(): Array` → `['match', ['coalesce', ['get','variety'], ''], 'Lakatan', '#7FA650', …, '#9AA0A6']`
  - `varietyLabel(name?: string): string` (unknown/missing → `Not recorded`)
  - `areaCountText(n: number): string`
  - `countByBarangay(features): Record<psgc, number>` (keyed by `barangay_psgc`)

- [ ] **Step 1: Tests** in `varieties.test.js`: colours per Global Constraints; `varietyColor(undefined)` and `varietyColor('Bungulan')` → `#9AA0A6`; `areaCountText(0)===''`, `(1)==='1 plantation area'`, `(3)==='3 plantation areas'`; `countByBarangay` on 3 fixture features in 2 psgc codes. In `mapStyle.test.js`: `addDataLayers` with a fake map (`addImage/hasImage/addSource/addLayer` spies) → plantation fill `fill-color`, outline `line-color` and points `circle-color` all equal `varietyColorExpression()`.
- [ ] **Step 2: Run** `npx vitest run src/components/map` → FAIL.
- [ ] **Step 3: Implement** `varieties.js`; in `mapStyle.js` replace the hatch fill with `fill-color: varietyColorExpression()`, `fill-opacity: 0.45`; outline and points use the same expression (remove `hatchImage` if unused).
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: colour plantation areas by banana variety`.

### Task 3: Legend, barangay label counts and info panel

**Files:**
- Modify: `src/components/map/MapLegend.jsx`, `src/components/map/MapView.jsx` (label element), `src/pages/MapPage.jsx` (barangay selection adds `areas`), `src/components/map/InfoPanel.jsx`, `src/pages/MapPage.css`
- Test: `src/components/map/MapLegend.test.jsx` (new), `src/components/map/InfoPanel.test.jsx`

**Interfaces:**
- Consumes: Task 2 exports.
- Produces: barangay selection `{ type:'barangay', feature, plantationCount, countIsDemo, areas: Array<{ id, plantation_code, variety, area_ha }> }`.

- [ ] **Step 1: Tests:**
  - Legend: with `plantations` visible shows heading `Plantation areas by variety (demonstration)` and the 4 variety names + `Not recorded`; hidden → no variety items.
  - InfoPanel plantation with `variety: 'Lakatan'` → row `Variety` / `Lakatan`; without variety → `Not recorded`.
  - InfoPanel barangay with 2 `areas` → `Plantation areas` row `2` and list items `DEMO-001 · Lakatan · 1.20 ha`; with 0 → `0` and no list.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement:** legend renders a variety sub-list (swatch `style={{background: color}}` + text); MapView label = name `<span>` + `<span class="barangay-label__count">` with `areaCountText(counts[psgc])`, count span omitted when text is empty; MapPage passes `areas` sorted by code; InfoPanel shows rows and `<ul>`; CSS for count line (smaller, muted) and swatches.
- [ ] **Step 4: Run** `npx vitest run src/components/map src/pages` → PASS.
- [ ] **Step 5: Commit** `feat: barangay plantation counts and variety legend on the map`.

### Task 4: Verify

- [ ] Full suite `npx vitest run`, `npm run lint`, `npm run build` all green.
- [ ] Browser (`/map`, mock mode): Lombog label shows `2 plantation areas` (or more); colours match legend; click Lombog → list; click an area → Variety row; phone width: panel list readable; Labels toggle hides counts.
- [ ] README: note variety + per-barangay count in the map section / demo data note.
- [ ] Commit `docs: variety and plantation counts on the map`.
