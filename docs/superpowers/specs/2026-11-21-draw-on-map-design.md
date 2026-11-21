# "Draw on map" in the portal (Leaflet-Geoman) — design

**Status:** builder-checked, awaiting approval · **Size:** project

## Intent and why
The Municipal Agriculturist (and admins) should be able to **map a banana plantation directly in the
system**, by drawing it on the portal's satellite map, instead of preparing a file in geojson.io or
QGIS and uploading it. The main use is **at the office, on a laptop, tracing a field over the
satellite imagery**. In the thesis demo the Agriculturist can draw a field and see it go through
review. Drawn fields must get the same checks, the same record of the original data, and the same
Verification approval as uploaded files.

## Goals
1. A **"Draw on map"** tab on **Upload Data**, next to the existing **"Upload a file"**. The upload
   flow itself stays unchanged.
2. A satellite map of Guindulman (the same EOxCloudless tiles, municipal outline, barangay lines and
   names) with our own buttons: **Draw field**, **Undo point** (while drawing), **Finish**, and
   **Delete field**.
3. **Fixing shapes:** after drawing, the selected field's corners can be **dragged**, and a corner
   can be added by dragging an edge's midpoint (Geoman edit mode).
4. **Live area:** while drawing, the area of the shape so far shows in hectares (2 decimals), and
   each finished field shows its area too.
5. **Per-field form** in a side list. Each field has:
   - **Barangay:** filled in automatically with the barangay containing the field (point-in-polygon
     on a point inside it), and changeable with a dropdown of the 19 barangays. The suggestion is
     **refreshed after every shape edit until the user picks a barangay by hand**. After that, their
     choice is kept, and the checks flag it if the shape no longer fits. If no barangay contains
     the field, the box is left empty and the check shows "Missing barangay". *(My call after the
     builder check.)*
   - **Date collected:** today by default (local date, YYYY-MM-DD);
   - **Plantation code:** optional; if left blank, the existing upload checks generate `P-001`,
     `P-002`… as they do for files;
   - **Variety:** a dropdown with Lakatan, Saba (Cardaba), Latundan, Cavendish, or blank;
   - **Remarks:** optional text.
6. **Several fields in one dataset**, for example a farmer's two plots.
7. **Live checks:** the existing `validateFeatures` runs on the drawn fields, problems show on the
   field in the list and in red on the map, and **Submit for review** is disabled while any error
   remains. The checks are: inside Guindulman, a valid polygon (no self-crossing), inside its chosen
   barangay, a valid date, and no duplicate codes.
8. **Dataset name and data source,** as on the upload tab. The name defaults to
   `Drawn fields YYYY-MM-DD` and the source to the first non-demo source. If any field's remarks
   contain the word **DEMO**, the existing rule forces the *Demonstration data* source.
9. **Submit uses the existing path.** The fields become a GeoJSON file in the browser, named
   `drawn-fields-YYYY-MM-DD.geojson`, with properties in the order `plantation_code`, `barangay`,
   `date_collected`, `variety`, `remarks`. Blank optional values (`plantation_code`, `variety`,
   `remarks`) are **left out** of the file, not saved as empty text. *(My call after the builder
   check.)* That file goes through `parseUpload` → `validateFeatures`
   → `uploadOriginalFile` (stored as the original file) → `createAndSubmitDataset` with
   `fileFormat: 'geojson'`. Success shows the same "Submitted for review" notice and clears the
   drawing.
10. **No accidental loss:**
    - **Inside the portal:** the drawing (fields and the draw tab's name and source) is kept in a
      small context provided by the portal layout. Switching tabs, or going to another portal page
      (e.g. Verification) and back, keeps the fields. No router change is needed.
    - **Leaving the portal:** the browser warns before a reload, closing the tab or leaving the site
      while unsubmitted fields exist. Signing out discards them.

    *(My call after the builder check.)*

## Non-goals
- Drawing at the farm with phone GPS ("walk the boundary"). The tool still works with taps on a
  tablet or phone, but it's designed for a laptop.
- Reshaping or deleting plantations that are already submitted or approved. A corrected shape is
  drawn again and submitted as before.
- Showing variety on the public map for database data. Variety is saved with each record (in its
  stored attributes, like uploads) but isn't displayed until variety support is added to the
  database.
- Holes in polygons, multi-part polygons, circles, rectangles, lines and points.
- Database or Edge Function changes.

## Anti-goals
- A second, weaker check path: drawn fields must not skip any check that files get.
- Losing a drawing by accident (tab switch, reload).
- Drawn demo/test fields that end up looking like real data: the existing DEMO rule applies.
- Changing the upload tab's behaviour or look.

## Constraints
- **`@geoman-io/leaflet-geoman-free`**, pinned exactly at **`2.20.8`** (MIT; peer dependency
  `leaflet ^1.2.0`). It's the only new dependency. Its CSS is imported once.
- **Geoman's own toolbar is hidden.** It's driven programmatically (`map.pm.enableDraw('Polygon')`,
  `layer.pm.enable()` and so on) from our buttons, in the portal's existing style.
- **Same map look as PreviewMap:** satellite tiles with the exact EOx attribution text, gold
  municipal outline, light barangay lines, a dark background when tiles fail, and panes isolated.
  Barangay names are shown so tracers know where they are.
- **Pure helpers in `src/lib/`, unit-tested:**
  - `suggestBarangay(geometry, barangays)` → the name or null (reuses `barangayAt`);
  - `fieldsToFeatureCollection(fields)` → a FeatureCollection with the property order above;
  - `drawnFile(fields, date)` → a `File` with that name and type `application/geo+json`;
  - `todayISO()`.
  The map component only reports shapes (GeoJSON geometry) up to the page.
- **Same rules as uploads:** only signed-in portal users, the same RPC and storage paths, nothing new
  in the frontend environment. The service key stays out of the frontend.

## Approaches (picked: A)
- **A — Leaflet-Geoman free** (picked): maintained, MIT, and adds corner dragging, adding corners
  and undo. One dependency, driven from our own buttons.
- B — our own click-to-draw, like the measure tool: no dependency, but no corner editing after
  drawing.
- (Dropped) Leaflet.draw: unmaintained for years.

## Design decisions (builder's starting point)
- **New component `src/portal/components/DrawMap.jsx`** (Leaflet + Geoman). Its props:
  `boundaries`, `fields` (`{ id, geometry, errors }[]`), `selectedId`, `mode`
  (`'idle' | 'drawing'`), `onCreate(geometry)`, `onEdit(id, geometry)`, `onSelect(id)`,
  `onDraftArea(ha | null)`. Error fields are outlined in red (`#e5654f`); the selected field is gold
  and editable.
- **New component `src/portal/components/DrawPanel.jsx`** (the "Draw on map" tab): the buttons, the
  field list with forms and per-field errors, the name and source, and Submit. **UploadPage** owns
  the tab switch and keeps `fields` in its own state, so they survive switching tabs.
- **Order of the field list:** the order the fields were drawn, labelled "Field 1", "Field 2"…
- **Validation:** validate on every change (draw, edit, or a form field) using the existing
  `validateFeatures(features, boundaries)` on the feature collection built from the fields.

- **Delete field** removes the field straight away, with no confirmation. It's a deliberate click on
  one field, and the field can be redrawn. *(My call.)*
- **One success notice:** the "Submitted for review" notice is shared by both tabs. *(My call.)*

## Left to the builder
How Undo point is called in Geoman, button icons, the exact list and form layout within the portal
style, test fixtures, and how Geoman is mocked or exercised in jsdom tests.
