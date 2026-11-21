# Switch the map to Leaflet + add Turf.js GIS tools — design

**Status:** builder-checked, awaiting approval · **Size:** project (two steps, one plan)

## Intent and why
The student wants the map engine to be **Leaflet** (their GIS prompt names Leaflet + GeoJSON +
EOxCloudless + Turf.js) and wants a professional GIS feel: measurements, coordinates and spatial
analysis. The app is a React + Vite thesis prototype demoed on a laptop to the Municipal
Agriculturist of Guindulman, Bohol. Everything that works today must keep working.

## Goals
**Step 1 — swap MapLibre for Leaflet with feature parity.** Everything the public map does today keeps
working and looks the same:
- EOxCloudless 2024 satellite tiles, the dark offline fallback with the *"Satellite imagery unavailable
  offline"* notice, and recovery when tiles return.
- Municipal outline (gold), barangay lines, a click target and highlight for barangays.
- Plantation polygons coloured by variety, and dots below zoom 14.
- Barangay name labels with counts, hidden below zoom 12 and hidden by the Labels toggle.
- Layer toggles, search with fly-to, the click popup, the info panel, and the selected-plantation highlight.
- The opening fly from all of Bohol to Guindulman, which respects reduced motion.
- Scale bar, zoom buttons, the visible credits (boundaries + EOx attribution), and the phone layout.
- The portal **PreviewMap** (Upload / Verification) also moves to Leaflet, so the project has one map
  library. Then `maplibre-gl` is removed.

**Step 2 — Turf.js GIS tools** (clearly labelled *"Calculated from boundary data — not official
statistics"*):
1. **Barangay measurements** (info panel): area in km² and ha, perimeter in km, and the list of
   neighbouring barangays.
2. **Plantation measurements** (info panel): the calculated area in ha (next to the stored area),
   the perimeter in m, and the **share inside its barangay**. That share is the area of (plantation ∩
   its assigned barangay, matched by `barangay_psgc`) ÷ the plantation's area, as %. It's a
   boundary-fit check, normally 100%. Below 99.5%, the panel adds *"Partly outside its barangay"*.
   *(My call after the builder check.)*
3. **Municipality summary:** total area and perimeter of Guindulman, plus the number of barangays.
4. **Coordinates:**
   - **Cursor:** live lat/lng of the cursor in the GIS tools card, on desktop only (phones have no
     cursor).
   - **Clicks:** every normal click adds the clicked point's lat/lng, and the barangay it falls in
     (point-in-polygon) or *"Outside Guindulman"*, to the **existing click popup** on every screen
     size. Phones see it without opening a sheet. *(My call after the builder check.)*
5. **Measure distance tool:**
   - **Turning it on:** the tool is a toggle. Turning it on closes the popup and clears the current
     selection. While it's on, clicks only measure; nothing gets selected.
   - **Measuring:** click point A, then point B. A dashed line is drawn and the result shows in a small
     **on-map readout chip** in m (under 1 km) or km with 2 decimals. The chip shows on every screen
     size and has an "Exit" button. A third click starts a new measurement.
   - **Leaving:** Esc, the chip's Exit button or the toggle turns it off and removes the line.

   *(My call after the builder check.)*

## Non-goals
- Region, province or other-municipality layers. Only Guindulman's municipality and 19 barangays exist
  in the project. The report explains what is missing and where to get it (HDX `cod-ab-phl`
  admin1/admin2). No large downloads without asking.
- Converting the app to vanilla HTML/JS, or using react-leaflet (approach A was chosen).
- Measuring arbitrary polygons that the user draws.

## Anti-goals
- Losing any current behaviour or credit/attribution text, or changing the design tokens, layout,
  header or portal.
- Presenting calculated measurements as official statistics.
- Editing or re-simplifying the boundary GeoJSON files.

## Constraints
- **Leaflet `1.9.4`**, pinned exact: the latest stable at the time of writing (2.0 is beta). This is
  the only new dependency. `@turf/turf` is already installed. Remove `maplibre-gl`.
- **EOx tiles:** `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg`,
  `maxNativeZoom` 17. The attribution text stays exactly as it is in `SATELLITE_ATTRIBUTION`.
  License CC BY-NC-SA 4.0 (non-commercial use only; already in the README).
- **Boundary files:** used as-is. Property names, inspected: `name`, `psgc_code`, `municipality`,
  `source`. The municipality file has `name` and `psgc_code`.
- Works offline in mock mode except for imagery. No new remote fonts or glyphs.
- Leaflet's attribution control is off, as MapLibre's is today. The existing credits bar stays the
  visible attribution and gains a short *"Map: Leaflet"* credit. *(My call after the builder check.)*

## Approaches (picked: A)
- **A — plain Leaflet driven from the existing React components** (picked): one small dependency,
  and the current pages and panels are untouched.
- B — react-leaflet: an extra dependency tied to React 19, with no extra features.
- C — rebuild as vanilla HTML/JS: ruled out, because it would discard the React app, portal and login.

## Design decisions (builder's starting point)
- **`src/components/map/leaflet.js`**: imports `leaflet` and its CSS once. It is used by MapView and
  PreviewMap.
- **`mapStyle.js`** keeps its constants (tiles, attribution, bounds, colours, `POINT_MAX_ZOOM`). MapLibre
  style objects are replaced by Leaflet path-style functions (for example, a plantation style uses
  `varietyColor(variety)` for fill and stroke with fill opacity 0.45). `varietyColorExpression` goes;
  `varietyColor` stays.
- **Z-order** uses custom Leaflet panes, from bottom to top: satellite → barangay fill/lines →
  municipality outline → plantations → plantation dots → labels → measure line.
- **Clicks:** a plantation click stops propagation so the barangay underneath does not also fire. A
  click on empty map clears the selection. In measure mode, clicks only measure.
- **Labels:** `L.marker` with an `L.divIcon` whose `html` is the element from `createBarangayLabel`,
  non-interactive.
- **Fallback hook** keeps its rule (3 tile errors since the last success, or no tile within 8 s, means
  unavailable; a later tile means available), driven by the tile layer's `tileerror`/`tileload`
  events. Its tests are kept and adapted.
- **No-WebGL path:** Leaflet does not need WebGL, so the WebGL message goes. A generic try/catch around
  map creation still shows *"The interactive map could not be started."* instead of crashing.
- **Analysis** lives in pure functions in `src/lib/gis/analysis.js` with unit tests. The UI only formats
  and displays the results. Units:
  - area: km² with 2 decimals, and ha with 2 decimals;
  - distance: m with 0 decimals under 1 km, otherwise km with 2 decimals;
  - coordinates: 5 decimals with N/E.
- **Neighbours:** barangays whose boundary comes within 10 m of the selected one. This tolerates the
  small gaps and overlaps in simplified boundaries.
- **Tools UI:** a "GIS tools" card in the existing left column (search → layers → tools → legend) with
  Measure distance, the coordinates readout and the municipality summary. On phones it sits inside
  the Layers sheet, like the legend. It uses the existing `map-card` styling.

- **State ownership:** MapView reports clicks (`onMapClick({lat,lng})`) and measure results upward;
  MapPage owns `measureMode` and the last measure result; the popup content is built in MapView from
  the clicked point + `barangayAt()`.

- **State ownership:**
  - MapView reports clicks (`onMapClick({ lat, lng })`) and measure results up to MapPage.
  - MapPage owns `measureMode` and the latest measure result.
  - MapView builds the popup content from the clicked point and `barangayAt()`.

## Left to the builder
Exact pane z-index numbers, CSS for Leaflet controls matching the current look, the measure-line
style, how the cursor readout throttles, and test fixtures.
