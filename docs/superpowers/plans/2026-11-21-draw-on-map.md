# Draw on Map Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A "Draw on map" tab on the portal's Upload Data page where staff trace plantation fields on the satellite map (Leaflet-Geoman), fill a short form per field, and submit them through the existing upload checks and Verification.

**Architecture:** Pure helpers in `src/lib/draw/` turn drawn fields into a GeoJSON `File`; that file goes down the existing `parseUpload → validateFeatures → uploadOriginalFile → createAndSubmitDataset` path. `DrawMap` (Leaflet + Geoman) only reports geometry; `DrawPanel` owns the form UI; a `DrawDraftContext` in `PortalLayout` keeps the drawing across tabs and portal pages.

**Tech Stack:** React 19, Leaflet 1.9.4, @geoman-io/leaflet-geoman-free 2.20.8, Turf 7, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-11-21-draw-on-map-design.md`

## Global Constraints
- `@geoman-io/leaflet-geoman-free` pinned exactly `2.20.8`; the only new dependency; Geoman toolbar hidden, driven by our buttons.
- File name `drawn-fields-YYYY-MM-DD.geojson`, type `application/geo+json`; property order `plantation_code, barangay, date_collected, variety, remarks`; blank optional values omitted.
- Dataset name default `Drawn fields YYYY-MM-DD`; source default first non-demo; DEMO-in-remarks rule forces the demo source (existing `isDemoFile`).
- Error colour `#e5654f`; selected field gold `COLORS.gold`; map look = PreviewMap (EOx tiles + exact attribution, gold outline, barangay lines, isolation).
- Variety choices: `Lakatan`, `Saba (Cardaba)`, `Latundan`, `Cavendish`, or blank.
- No database / Edge Function changes; upload tab behaviour unchanged.

## Review Focus
1. Drawing kept when switching tabs and when visiting another portal page and returning (Task 4 test: unmount/remount UploadPage under the same provider keeps fields).
2. Reload/close with unsubmitted fields shows the browser warning; none after submit or with zero fields (Task 4 test on `beforeunload` `preventDefault`).
3. Barangay re-suggested after shape edits until picked by hand, then kept (Task 1 reducer test).
4. A field drawn across the municipal edge or into the sea is flagged and blocks Submit (Task 3 test using the real validator).
5. Geoman toolbar never appears; Undo point removes only the last vertex while drawing (Task 2 browser check — Geoman can't be fully driven in jsdom).

---

### Task 1: Draft model and file helpers

**Files:**
- Create: `src/lib/draw/drawDraft.js`, `src/lib/draw/drawDraft.test.js`

**Interfaces (Produces):**
- Field shape: `{ id: string, geometry: GeoJSON.Polygon, barangay: string, barangayTouched: boolean, date_collected: string, plantation_code: string, variety: string, remarks: string }`
- `todayISO(now = new Date()): string` (local date)
- `suggestBarangay(geometry, barangays): string | null` (name; uses `barangayAt` on a point inside the polygon — `pointOnFeature`)
- `draftReducer(state, action)` with `state = { fields: Field[] }` and actions:
  `{ type:'add', id, geometry, barangays, today }` (suggests barangay, date = today, blanks),
  `{ type:'reshape', id, geometry, barangays }` (re-suggest only if `!barangayTouched`),
  `{ type:'update', id, patch }` (patch.barangay sets `barangayTouched: true`),
  `{ type:'remove', id }`, `{ type:'clear' }`
- `fieldsToFeatureCollection(fields): FeatureCollection` (property order + omit blank optionals)
- `drawnFile(fields, date): File`

- [ ] **Step 1: Tests:** `todayISO(new Date(2026, 10, 21, 23, 30))==='2026-11-21'`; `suggestBarangay(square inside Lombog)==='Lombog'`, sea square → `null`; reducer: add → barangay `Lombog`, date today, `barangayTouched:false`; reshape into Mayuga → `Mayuga`; update `{barangay:'Bato'}` then reshape → still `Bato`; remove/clear; `fieldsToFeatureCollection` keys exactly `['barangay','date_collected']` when optionals blank and full order when filled; `drawnFile(...).name==='drawn-fields-2026-11-21.geojson'`, `.type==='application/geo+json'`, and `parseUpload(file)` (real) returns the features.
- [ ] **Step 2: Run** `npx vitest run src/lib/draw` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: draw draft model and GeoJSON file helpers`.

### Task 2: DrawMap (Leaflet + Geoman)

**Files:**
- Modify: `package.json` (add Geoman `2.20.8`)
- Create: `src/portal/components/DrawMap.jsx`, `src/portal/components/DrawMap.css`, `src/portal/components/DrawMap.test.jsx`

**Interfaces:**
- Consumes: `leaflet.js`, `mapStyle.js` (`SATELLITE_TILES`, `satelliteLayerOptions`, `toLatLngBounds`, `COLORS`, `labelPoint`), `createBarangayLabel`, `areaHa`.
- Produces: `DrawMap({ boundaries, fields: Array<{id, geometry, hasError}>, selectedId, drawing: boolean, undoSignal: number, onCreate(geometry), onEdit(id, geometry), onSelect(id), onDraftArea(ha|null) })`. Paths carry class `drawn-field` (+ `drawn-field--error`, `drawn-field--selected`).

- [ ] **Step 1: Tests** (jsdom; if Geoman can't initialise in jsdom, mock `@geoman-io/leaflet-geoman-free` and ledger a Ruling): renders one `.leaflet-container`; draws 2 `path.drawn-field` for 2 fields, the error one has stroke `#e5654f`; clicking a field path calls `onSelect(id)`; no `.leaflet-pm-toolbar` in the DOM.
- [ ] **Step 2: Run** `npx vitest run src/portal/components/DrawMap.test.jsx` → FAIL.
- [ ] **Step 3: Implement**; `npm install @geoman-io/leaflet-geoman-free@2.20.8 --save-exact`; `drawing` true → `map.pm.enableDraw('Polygon', { snappable:false })`, false → `disableDraw`; `pm:create` → `onCreate(geojson.geometry)` then remove Geoman's temp layer (fields are re-rendered from props); vertex events while drawing → `onDraftArea(areaHa)`; selected field → `layer.pm.enable()` and `pm:edit` → `onEdit`; `undoSignal` change → remove last vertex of the shape being drawn.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: DrawMap with Leaflet-Geoman`.

### Task 3: DrawPanel (buttons, field forms, submit)

**Files:**
- Create: `src/portal/components/DrawPanel.jsx`, `src/portal/components/DrawPanel.css`, `src/portal/components/DrawPanel.test.jsx`

**Interfaces:**
- Consumes: Task 1 helpers; `validateFeatures`, `toRpcFeatures`, `parseUpload`; `uploadOriginalFile`, `createAndSubmitDataset`; `DrawMap` (mocked in tests).
- Produces: `DrawPanel({ boundaries, sources, draft, dispatch, meta: {name, sourceId}, setMeta, onSubmitted({name, count}) })`.

- [ ] **Step 1: Tests** (DrawMap mocked to expose `onCreate`): buttons `Draw field`, `Finish`, `Undo point` (enabled only while drawing); after `onCreate` (Lombog square) list shows `Field 1` with Barangay select `Lombog`, date today, area in ha; editing variety/remarks updates; `Delete field` removes it; a field outside Guindulman shows `Polygon is outside the Guindulman boundary.` and Submit is disabled; with a valid field Submit calls `uploadOriginalFile` with a file named `drawn-fields-<today>.geojson` then `createAndSubmitDataset` with `fileFormat:'geojson'` and the default name `Drawn fields <today>`; DEMO in remarks with a non-demo source shows the existing DEMO message and blocks Submit.
- [ ] **Step 2: Run** `npx vitest run src/portal/components/DrawPanel.test.jsx` → FAIL.
- [ ] **Step 3: Implement** (reuse upload page's source select + DEMO rule; extract `isDemoFile` to `src/lib/upload/demo.js` if needed and ledger).
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: Draw on map panel`.

### Task 4: Tabs, draft context, unload warning

**Files:**
- Create: `src/portal/DrawDraftContext.jsx` (provider + `useDrawDraft()`), `src/portal/DrawDraftContext.test.jsx`
- Modify: `src/portal/PortalLayout.jsx` (wrap `<Outlet />` in provider), `src/portal/pages/UploadPage.jsx` (tabs `Upload a file` / `Draw on map`, shared success notice), `src/portal/pages/UploadPage.css`, `src/portal/pages/UploadPage.test.jsx`

**Interfaces:** `useDrawDraft() → { draft, dispatch, meta, setMeta }`; provider registers `beforeunload` (calls `preventDefault`, sets `returnValue`) only while `draft.fields.length > 0`.

- [ ] **Step 1: Tests:** UploadPage shows both tabs, `Upload a file` selected by default and existing upload tests still pass; switching to `Draw on map` shows `Draw field`; provider test: dispatch add → unmount child → remount child under same provider → field still there; `beforeunload` event `defaultPrevented` true with 1 field, false with 0.
- [ ] **Step 2: Run** `npx vitest run src/portal` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: Draw on map tab on Upload Data, drawing kept across portal pages`.

### Task 5: Verify and document

- [ ] Full suite `npx vitest run`, `npm run lint`, `npm run build` → green; `grep -r leaflet-pm-toolbar` styles hidden.
- [ ] Browser (portal needs the student's sign-in — ask them to sign in, never type credentials): draw a Lombog field, drag a corner, undo a point, live ha, auto barangay, second field, outside-boundary field turns red, Submit → Verification shows the dataset with the stored `drawn-fields-*.geojson`; switch tabs/pages and back keeps fields; phone width usable.
- [ ] README: "Drawing fields in the portal" in Using the portal + table row; fix the geojson.io guide wording (`Export`, not `Save`).
- [ ] Commit `docs: drawing fields in the portal`.
