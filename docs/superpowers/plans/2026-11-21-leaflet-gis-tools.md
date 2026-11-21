# Leaflet Map + Turf GIS Tools Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace MapLibre with Leaflet 1.9.4 with full feature parity (public map + portal preview), then add Turf.js measurements, coordinates, point-in-polygon, neighbours and a distance tool.

**Architecture:** Plain Leaflet driven from the existing React components (`MapView`, `PreviewMap`); `mapStyle.js` becomes Leaflet style functions + panes. All GIS maths is pure functions in `src/lib/gis/` (unit-tested); components only display results.

**Tech Stack:** React 19, Vite, Leaflet 1.9.4, @turf/turf 7, Vitest + Testing Library (jsdom).

**Spec:** `docs/superpowers/specs/2026-11-21-leaflet-gis-tools-design.md`

## Global Constraints
- `leaflet` pinned exactly `1.9.4`; the only new dependency. Remove `maplibre-gl` when nothing imports it.
- Tiles `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg`, `maxNativeZoom: 17`; attribution text = existing `SATELLITE_ATTRIBUTION`, unchanged; credits bar adds `Map: Leaflet`.
- Calculated values carry the note `Calculated from boundary data — not official statistics`.
- Units: area `X.XX km²` and `X.XX ha` (ha with thousands separator); distance `< 1000 m → "N m"` (0 dp), else `"N.NN km"`; coordinates 5 dp with `N`/`S`, `E`/`W` (e.g. `9.76543° N, 124.48765° E`).
- Neighbour tolerance 10 m. "Partly outside its barangay" shown when share < 99.5 %.
- Boundary GeoJSON files are not modified. Design tokens, header, portal and copy stay as they are.

## Review Focus
1. Offline demo: tiles fail → dark background + "Satellite imagery unavailable offline" notice, recovery when tiles return (Task 1 hook tests + Task 3 browser check with network blocked).
2. React StrictMode double-mount / hot reload must not leave two maps or duplicate layers in the container (Task 2 test: render, unmount, render → one `.leaflet-container`).
3. Clicking a plantation must not also select the barangay under it; clicking empty map clears selection (Task 2 test via simulated Leaflet click events).
4. Measure mode must not select features and must clean up its line on exit/Esc (Task 6 tests).
5. Phone layout: tools inside the Layers sheet, popup shows coordinates, measure chip visible (Task 7 browser check at 375×812).

---

### Task 1: Leaflet foundation — dependency, styles, panes, fallback hook

**Files:**
- Modify: `package.json` (add `leaflet` `1.9.4`), `src/components/map/mapStyle.js`, `src/components/map/useBasemapFallback.js`
- Create: `src/components/map/leaflet.js`
- Test: `src/components/map/mapStyle.test.js`, `src/components/map/useBasemapFallback.test.js`

**Interfaces:**
- Produces:
  - `leaflet.js`: `export default L` (imports `leaflet` + `leaflet/dist/leaflet.css` once).
  - `mapStyle.js` keeps `SATELLITE_TILES`, `SATELLITE_ATTRIBUTION`, `BOUNDARY_ATTRIBUTION`, `BOHOL_BOUNDS` (`[minLng,minLat,maxLng,maxLat]`), `COLORS`, `POINT_MAX_ZOOM`, `labelPoint`; adds `PANES` (`{ barangays, municipality, plantations, dots, labels, measure }` → `{ name, zIndex }`, increasing 410…460), `toLatLngBounds(bbox) → [[minLat,minLng],[maxLat,maxLng]]`, `municipalityStyle()`, `barangayStyle(selected: boolean)`, `plantationStyle(feature, selected: boolean)`, `plantationDotStyle(feature, selected: boolean)`, `satelliteLayerOptions()` (`{ maxNativeZoom:17, maxZoom:19, attribution, opacity:0.92 }`). Removes `buildMapStyle`, `addDataLayers`, `LAYER_IDS`, and `varietyColorExpression` usage (delete `varietyColorExpression` from `varieties.js` + its test).
  - `useBasemapFallback(tileLayer, { timeoutMs = 8000 })` → `{ satelliteAvailable }`, listening to the layer's `tileerror` / `tileload` (Leaflet `.on/.off`). Same rule as today.

- [ ] **Step 1: Tests.** `mapStyle.test.js`: `municipalityStyle().color === '#C9A227'`; `barangayStyle(true).fillOpacity === 0.16`, `barangayStyle(false).fillOpacity <= 0.01` (still clickable); `plantationStyle({properties:{variety:'Latundan'}}, false)` → `fillColor/color === '#E86FA8'`, `fillOpacity === 0.45`; selected → `color === COLORS.gold`, `weight === 3`; missing variety → `#9AA0A6`; `toLatLngBounds([1,2,3,4])` → `[[2,1],[4,3]]`; `satelliteLayerOptions()` matches tile constraints (keep the existing EOX URL/attribution assertions). Fallback tests: replace `emit('error',{sourceId})` with `emit('tileerror', {})` / `emit('tileload', {})`; keep all existing scenarios (3 errors → false; timeout → false; later load → true; errors counted since last success).
- [ ] **Step 2: Run** `npx vitest run src/components/map/mapStyle.test.js src/components/map/useBasemapFallback.test.js` → FAIL.
- [ ] **Step 3: Implement**; `npm install leaflet@1.9.4 --save-exact`.
- [ ] **Step 4: Run** same command → PASS. (MapView/PreviewMap are still MapLibre and now broken imports are expected only if they used removed exports — keep removed exports until Task 2/3 if needed and ledger it.)
- [ ] **Step 5: Commit** `feat: Leaflet styles, panes and tile fallback hook`.

### Task 2: MapView on Leaflet (public map parity)

**Files:**
- Modify: `src/components/map/MapView.jsx` (rewrite internals; same props), `src/pages/MapPage.jsx` (credits `Map: Leaflet`), `src/pages/MapPage.css` (replace `.maplibregl-*` rules with `.leaflet-*` equivalents: zoom buttons, scale, popup `map-popup-wrap`, container background `COLORS.background`)
- Delete: `src/pages/MapPage.nowebgl.test.jsx` → replaced by `src/pages/MapPage.maperror.test.jsx`
- Test: `src/pages/MapPage.test.jsx`, `src/components/map/MapView.test.jsx` (new)

**Interfaces:**
- Consumes: Task 1 exports; `createBarangayLabel`, `countByBarangay`, `resolveClick` (may be dropped if unused — ledger).
- Produces: `MapView` props unchanged (`data, visibility, selection, onSelect, flyTarget, onReady, onSatelliteStatus, onMapError`). Error copy: `The interactive map could not be started.`

Behaviour to keep (from current MapView): open on `BOHOL_BOUNDS`, then `flyToBounds(municipality, { padding:[48,48], duration: 2.5 })` (`animate:false` when reduced motion); zoom control bottom-right, metric scale bottom-left, `attributionControl:false`; container class `labels-zoomed-out` when zoom < 12; dots shown only when zoom < `POINT_MAX_ZOOM`; label markers non-interactive `L.divIcon({ html: createBarangayLabel(...), className:'' })`; popup (`className:'map-popup-wrap'`, no close button) with code + `Demonstration data · {barangay}` or name + `Barangay`; layer toggles add/remove layer groups; labels toggle; `flyTarget` → `fitBounds(..., { padding:[80,80], maxZoom:16 })`; selection highlight via `setStyle`.

- [ ] **Step 1: Tests** (real Leaflet in jsdom; if Leaflet cannot run in jsdom, mock `leaflet` like the old maplibre mock and ledger a Ruling):
  - `MapPage.test.jsx`: keep banner/credits/search tests; credits contain `Map: Leaflet`; legend-in-tools test stays.
  - `MapView.test.jsx`: `render → unmount → render` leaves exactly one `.leaflet-container`; with data, 19 `.barangay-label` elements; firing `click` on a plantation layer calls `onSelect({type:'plantation', id})` once and not the barangay; map `click` on empty → `onSelect(null)`; visibility `labels:false` hides labels.
  - `MapPage.maperror.test.jsx`: mock `leaflet` so `L.map` throws → alert `The interactive map could not be started.`
- [ ] **Step 2: Run** `npx vitest run src/pages src/components/map` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: public map runs on Leaflet`.

### Task 3: PreviewMap on Leaflet, remove MapLibre, parity check

**Files:**
- Modify: `src/portal/components/PreviewMap.jsx`, `src/portal/components/PreviewMap.css`, `package.json` (remove `maplibre-gl`), `README.md` (map library mentions)
- Delete: `src/components/map/maplibre.js`
- Test: `src/portal/components/PreviewMap.test.jsx` (new)

**Interfaces:** `PreviewMap` props unchanged (`boundaries, features, errorIndexes, label`); error rows `#e5654f`, others `COLORS.plantation`, fill 0.45; fits to drawable features (`maxZoom:16`); no-map fallback silent.

- [ ] **Step 1: Test:** renders one `.leaflet-container` with `aria-label` = label; with 2 features (one error index) draws 2 paths, one with stroke `#e5654f`.
- [ ] **Step 2: Run** `npx vitest run src/portal/components/PreviewMap.test.jsx` → FAIL.
- [ ] **Step 3: Implement**; `npm uninstall maplibre-gl`; `grep -r maplibre src` → no matches.
- [ ] **Step 4: Run** full suite `npx vitest run`, `npm run lint`, `npm run build` → all green.
- [ ] **Step 5: Browser parity check** (mock mode, `/map` at 1024×700 and 375×812; portal Upload with `demo-plantations-batch2.geojson`): imagery, fly-in, boundaries, labels+counts, variety colours, dots when zoomed out, click popup/panel/highlight, search Lombog, toggles, legend, offline (block `tiles.maps.eox.at`) → notice + dark base. Note any difference and fix before committing.
- [ ] **Step 6: Commit** `feat: portal preview on Leaflet; remove MapLibre`.

### Task 4: GIS analysis functions

**Files:**
- Create: `src/lib/gis/analysis.js`, `src/lib/gis/analysis.test.js`, `src/lib/gis/measure.js`, `src/lib/gis/measure.test.js`

**Interfaces (Produces):**
- `areaKm2(feature): number`, `areaHa(feature): number`, `perimeterKm(feature): number`
- `distanceMeters(a: [lng,lat], b: [lng,lat]): number`
- `formatArea(km2): string` → `"1.24 km² · 123.64 ha"`; `formatHa(ha): string` → `"1,234.50 ha"`; `formatDistance(m): string`; `formatCoord(lat, lng): string`
- `barangayAt(point: [lng,lat], barangays: FeatureCollection): Feature | null`
- `neighbours(feature, barangays, toleranceM = 10): string[]` (names, sorted, excludes itself)
- `shareInside(plantation, barangay): number` (0–100)
- `measure.js`: `nextMeasure(state: { a?: [lng,lat], b?: [lng,lat] }, point) → state` (empty→{a}; {a}→{a,b}; {a,b}→{a:point}); `measureResult(state) → { meters } | null`

- [ ] **Step 1: Tests:** square `[[0,0],[0.01,0],[0.01,0.01],[0,0.01],[0,0]]` → `areaKm2` ≈ 1.2364 (±0.01), `areaHa` = km²×100, perimeter ≈ 4.45 km (±0.02); `distanceMeters([124.4,9.7],[124.5,9.7])` ≈ 10 970 (±30); `formatDistance(850)==='850 m'`, `(1250)==='1.25 km'`; `formatCoord(9.765432,124.487654)==='9.76543° N, 124.48765° E'`, negative → `S`/`W`; `formatArea(1.2364)==='1.24 km² · 123.64 ha'`; real data (`loadBoundaries`, `loadPlantations`): `barangayAt(labelPoint(Lombog))` is Lombog, `[124.6, 9.7]` → `null`; `neighbours(Lombog)` non-empty, excludes Lombog, every barangay has ≥ 1 neighbour; `shareInside` = 100 (±0.5) for every mock plantation with its own barangay; a plantation shifted half outside → between 1 and 99; `nextMeasure` 3-click cycle; `measureResult({a})===null`.
- [ ] **Step 2: Run** `npx vitest run src/lib/gis` → FAIL.
- [ ] **Step 3: Implement** with `@turf/turf` (`area`, `length` of `polygonToLine`, `distance`, `booleanPointInPolygon`, `buffer`+`booleanIntersects`, `intersect`).
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: Turf GIS analysis functions`.

### Task 5: Measurements in the info panel + municipality summary card

**Files:**
- Modify: `src/components/map/InfoPanel.jsx`, `src/pages/MapPage.jsx` (pass `barangays` + municipality to panel / tools), `src/pages/MapPage.css`
- Create: `src/components/map/GisToolsCard.jsx` (summary now; coordinates + measure toggle added in Task 6)
- Test: `src/components/map/InfoPanel.test.jsx`, `src/components/map/GisToolsCard.test.jsx`

**Interfaces:** selection objects gain `measurements`:
- barangay: `{ areaKm2, perimeterKm, neighbours: string[] }`
- plantation: `{ areaHa, perimeterM, sharePct }`
computed in MapPage `selected` memo from Task 4 functions. `GisToolsCard({ municipality, barangayCount, cursor, measureMode, onToggleMeasure })`.

- [ ] **Step 1: Tests:** barangay panel shows `Area` = `formatArea(...)`, `Perimeter` = `N.NN km`, `Neighbouring barangays` list, and the note text; plantation panel shows `Calculated area`, `Perimeter` (`N m`), `Inside its barangay` `100%`; sharePct 80 → `Partly outside its barangay`; tools card shows `Guindulman` total area, perimeter, `19 barangays`, and the note.
- [ ] **Step 2: Run** `npx vitest run src/components/map` → FAIL.
- [ ] **Step 3: Implement**; tools card placed in the left column between layers and legend; on phones inside the Layers sheet (same pattern as the legend).
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: calculated measurements and municipality summary`.

### Task 6: Coordinates and measure-distance tool

**Files:**
- Modify: `src/components/map/MapView.jsx` (props `measureMode`, `onMeasure`, `onCursor`; popup adds coordinate + barangay lines; measure pane line + markers), `src/components/map/GisToolsCard.jsx`, `src/pages/MapPage.jsx` (owns `measureMode`, `measure` state; Esc handler), `src/pages/MapPage.css`
- Create: `src/components/map/popupContent.js`, `src/components/map/MeasureChip.jsx`
- Test: `src/components/map/popupContent.test.js`, `src/components/map/MeasureChip.test.jsx`, `src/components/map/MapView.test.jsx`, `src/components/map/GisToolsCard.test.jsx`

**Interfaces:**
- `popupContent({ title, subtitle, lat, lng, barangayName }) → HTMLElement` (lines: title, subtitle, `formatCoord`, `In {barangayName}` or `Outside Guindulman`).
- `MeasureChip({ result: {meters}|null, onExit })` → text `Click a point to start` / `Click a second point` / `Distance: {formatDistance}` + `Exit` button.
- `onCursor({lat,lng}|null)`; `onMeasure(state)`.

- [ ] **Step 1: Tests:** popupContent lines for inside/outside; MeasureChip three states + Exit calls `onExit`; GisToolsCard shows `formatCoord` of `cursor`, `Move the pointer over the map` when null, toggle button `Measure distance` with `aria-pressed`; MapView in `measureMode`: map clicks call `onMeasure` and never `onSelect`, plantation click does not select; leaving measure mode removes measure layers (no `.measure-line` path).
- [ ] **Step 2: Run** `npx vitest run src/components/map src/pages` → FAIL.
- [ ] **Step 3: Implement**; entering measure mode clears selection + popup; Esc exits; cursor updates throttled with `requestAnimationFrame`.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: coordinates readout and measure-distance tool`.

### Task 7: Verify and document

- [ ] Full suite `npx vitest run`, `npm run lint`, `npm run build` → green.
- [ ] Browser (mock mode) at 1024×700 and 375×812: click Lombog → area/perimeter/neighbours; click a plantation → measurements; popup coordinates + barangay; measure two points → chip distance; Esc exits; cursor readout; phone Layers sheet shows tools + legend; no overlap.
- [ ] README: map section (Leaflet, GIS tools, "calculated, not official"), and "Missing datasets": regions/provinces/other municipalities not included — source HDX `cod-ab-phl` admin1/admin2.
- [ ] Commit `docs: Leaflet map and GIS tools`.
