# Banana Plantation Mapping System — Guindulman, Bohol — Design

Date: 2026-11-19 · Status: draft for approval

## 1. Intent and why

A thesis prototype: a GIS-based banana plantation mapping and visualization system for the Municipality of Guindulman, Bohol. It will first be **demonstrated to the Municipal Agriculturist** to show what the system could do for the Municipal Agriculture Office (MAO). Before MAO hands over real plantation data, the system runs on clearly labeled **demonstration (mock) data**. When verified data arrives, it gets imported through the portal. The app is not rebuilt.

The student decided the build order: **the cinematic public site and the map come first and get polished for the demo. The Supabase login, upload, and approval portal comes second.**

## 2. Goals, non-goals, anti-goals

**Goals**
- A cinematic landing page with the student's existing Google Flow video as the centerpiece.
- Public pages: Home, Research Information, GIS Map Viewer, About the System.
- An interactive map of Guindulman with official barangay boundaries, sample plantation polygons, layer toggles, a legend, search, an info panel, and popups.
- One data service with a `mock` mode and a `supabase` mode, switched by one environment variable. UI components never import mock files directly.
- Phase 2: Supabase Auth with three roles (public, agriculturist, admin), an upload-validate-preview-submit flow, single-reviewer approve/reject (either role may decide, and rejecting requires a reason), reports, and an audit trail. All permissions are enforced by RLS and database functions, not only by the UI.

**Non-goals**
- Disease prediction, yield or harvest forecasting, AI analysis, farm management.
- Real-time 3D geography. The hero is a pre-rendered video and is presented as one.
- XLSX upload in v1. It can be added later if it can be done reliably.

**Anti-goals** (failure even if it technically works)
- Mock polygons or statistics that could be mistaken for real findings. Every mock feature, number, and chart carries a visible "Demonstration data" label.
- Fabricated accuracy figures. The accuracy section shows an empty state until real validation results exist.
- A boundary presented as factual that doesn't come from a verified source.
- Pending or rejected data reachable by the public, or any user able to change their own role.
- A generic admin-template look.

## 3. Constraints and verified facts

- **Existing assets** (project root, no code yet):
  - `Geospatial_animation_of_Bohol_Is…_ef212e34.mp4` (6.7 MB, Google Flow).
  - `Banana Plantation Mapping Badge (1).png` (the logo).
  - Five Google Maps screenshots. These are **reference only** and must not be published, because Google's terms forbid it. One contains a hand-traced red Guindulman outline, which is not a verified boundary.
- **Boundaries source (verified 2026-11-19):** HDX dataset `cod-ab-phl`, "Philippines – Subnational Administrative Boundaries". Source: NAMRIA and PSA. License: CC BY-IGO. Last modified 2026-05-28. Downloads are national files: GDB zip 361 MB, SHP zip 929 MB, GeoJSON zip 1.06 GB. Downloading one needs the student's explicit OK (see §8).
- **Satellite basemap (verified 2026-11-19):** EOX Sentinel-2 cloudless XYZ tiles respond at `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg` (2020–2024 layers return 200). License: CC BY-NC-SA 4.0 for non-commercial use, which fits a thesis. The map must show this attribution: "EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2024)".
- **Environment:** Windows 11, Node 26 / npm 11, Python 3, git. No ffmpeg and no Supabase CLI. The folder is not a git repo yet. A Supabase MCP connection is available for creating the project schema in Phase 2.
- The student is a CS undergraduate. Every manual step must give exact commands, say which terminal (PowerShell) to use, and name exact file locations.

## 4. Approaches considered

| Approach | Trade-off | Verdict |
|---|---|---|
| **A. Vite + React (JS) + React Router + MapLibre + GSAP + supabase-js** | Components keep the 8+ portal screens and shared auth state manageable. The student must learn React basics. | **Chosen by the student.** |
| B. Vite + plain HTML/CSS/JS | Simplest to read, but the portal turns into hand-written DOM juggling that gets brittle. | Rejected |
| C. Next.js | Server features duplicate what Supabase already provides, and there's more to learn. | Dropped early |

Map library: **MapLibre GL JS** (not Leaflet). It has smooth `flyTo` (to continue from the video), handles vector layers well, and needs no API key. **No Three.js:** the video is the 3D centerpiece, so a Three.js scene would add weight without serving the brief.

## 5. Architecture

### 5.1 Project layout (my call)
```
/                         Vite project root (= current folder)
  public/
    media/hero.mp4        copy of the Google Flow video (original stays untouched)
    media/hero-poster.jpg poster frame captured from the video
    data/boundaries/      guindulman_municipality.geojson, guindulman_barangays.geojson (from HDX)
    brand/logo.png        copy of the badge
  src/
    config/dataSource.js  reads VITE_DATA_MODE = "mock" | "supabase"
    data/mock/            plantations.geojson, plantation-records.json, dashboard-statistics.json
    services/             plantation-service.js, map-service.js, data-source-service.js,
                          adapters/mock-adapter.js, adapters/supabase-adapter.js
    lib/supabase.js       client created from VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY
    lib/validation/       upload parsers + geometry/field validators (Phase 2)
    components/           layout, nav, map controls, DemoDataBadge, etc.
    pages/                Home, Research, MapViewer, About, Login, portal/*
    styles/tokens.css     design tokens
  scripts/extract-boundaries.py   one-time HDX → Guindulman extraction
  supabase/migrations/    SQL for Phase 2
  .env.example            placeholders only
  docs/                   this spec, setup guide
```

### 5.2 Data service
- Pages call service functions such as `getPublicPlantations()`, `getPlantationRecords(filters)`, `getSummaryStats()`, `getBoundaries()`. The functions return plain objects and GeoJSON.
- `data-source-service.js` picks the adapter from `VITE_DATA_MODE`. Both adapters return the same shapes. Every returned record and feature carries `status` and `is_demo`, and the UI renders the demo badge from that flag, not from the mode.
- Mock data is never written into Supabase tables that hold real data (see 6.2 for the optional demo rows).
- **Mock polygons:** a small set (about 15–25) of simple shapes generated inside the official Guindulman barangay polygons, avoiding the coast. Every feature has `is_demo: true`, `status: "MOCK"`, `source: "Demonstration data – not an actual plantation"`, and IDs prefixed `DEMO-`. Areas are computed from geometry with Turf, so the numbers are internally consistent but explicitly illustrative. Generation is a script (`scripts/generate-mock.js`) so it is reproducible and obviously synthetic.

### 5.3 Pages and routes
- `/` **Home:**
  - Full-screen video hero (muted, autoplay, `playsinline`, poster, pause control).
  - When the video ends, it rests on its final frame and the title, intro, and the "Explore the Map" and "Research" buttons fade in.
  - Below the hero: Study Area and About sections with GSAP ScrollTrigger reveals.
  - The video's boundary is AI-generated, so the hero carries a small caption: "Cinematic illustration — official boundaries on the map".
- `/research`: rationale, objectives, scope and limitations, study area, significance. The student supplies the text. Until then, neutral placeholders that are clearly marked "[to be supplied]". No invented findings.
- `/map` **Map Viewer:**
  - Full-bleed map with the EOX satellite basemap, municipal outline, barangay boundaries and labels, and the plantation layer.
  - Layer panel, legend, zoom and compass, barangay/plantation-ID search, a side info panel (bottom sheet on mobile), popups on click, a loading indicator, and a persistent demo-data banner.
  - Attribution for EOX and NAMRIA/PSA (HDX).
  - Opens with a `flyTo` from a Bohol-wide view into Guindulman, echoing the video.
- `/about`: system purpose and how it supports planning and access to spatial information.
- Phase 2: `/login`, then `/portal` with Overview, Plantation Map, Records, Upload, Verification, Reports, Activity History, and Account Settings. Admins also get Users, Map Layers, and System Settings.

### 5.4 Hero video handling (my call)
- **Normal playback, not scroll-scrubbing.** Smooth scrubbing needs the video re-encoded with dense keyframes, and ffmpeg isn't installed. Choppy scrubbing would look worse than clean playback. Scrubbing can be added later if the video is re-encoded.
- The builder captures the poster and final frame in the browser, so ffmpeg isn't needed.
- With `prefers-reduced-motion`, show the poster plus a play button instead of autoplaying.

## 6. Phase 2 — Supabase design

### 6.1 Tables
- **`profiles`:** `id` (FK to `auth.users`), `full_name`, `role` (`agriculturist` | `admin`), `active`, timestamps. Users can't update `role`: a column privilege revoke plus a trigger guard. Only admins change roles, via an RPC.
- **`study_areas`:** `id`, `name`, `geom MultiPolygon 4326`, `source`, `license`.
- **`barangays`:** `id`, `psgc_code` (unique), `name`, `study_area_id`, `geom`, `source`.
- **`data_sources`:** `id`, `name`, `type` (MAO survey, Sentinel-2 classification, field GPS, demo…), `description`, `citation`.
- **`datasets`:** `id`, `name`, `data_source_id`, `original_file_path` (Storage), `file_format`, `status`, `revision_of` (FK to `datasets`), `uploaded_by`, `submitted_at`, `reviewed_by`, `reviewed_at`, `review_reason`, `is_published`, `is_demo`, timestamps.
- **`plantation_areas`:** `id`, `plantation_code`, `dataset_id`, `barangay_id`, `area_ha numeric` (check > 0), `geom MultiPolygon 4326` (GiST index, `ST_IsValid` check), `date_collected`, `status`, `is_demo`, `remarks`, `created_by`, `updated_by`, timestamps.
- **`map_layers`:** layer registry managed by admins (name, type, visible by default, style JSON, sort order).
- **`accuracy_assessments`:** `dataset_id`, `method`, `overall_accuracy`, `kappa`, `confusion_matrix jsonb`, `notes`, `entered_by`. Stays empty until real results exist.
- **`approval_history`:** `dataset_id`, `decision`, `reason`, `decided_by`, `decided_at`.
- **`activity_logs`:** `actor`, `action`, `entity_type`, `entity_id`, `details jsonb`, `created_at`. Written by triggers and RPCs, never directly by clients.

### 6.2 Statuses and workflow
- **Statuses** (on datasets, mirrored to their plantation rows): `MOCK`, `DRAFT`, `PENDING`, `APPROVED`, `REJECTED`, `ARCHIVED`.
- **Flow:**
  1. Upload creates a `DRAFT` dataset and stores the original file in the private Storage bucket `uploads`.
  2. Validation runs.
  3. The `submit_dataset(id)` RPC moves it to `PENDING`.
  4. The `review_dataset(id, decision, reason)` RPC (SECURITY DEFINER) checks the caller's role is in (`agriculturist`, `admin`). **Self-approval is allowed** (decided by the student: the MAO may have only one agriculturist). When the reviewer is also the uploader, `approval_history.self_review = true` is recorded and shown as a "Self-approved" tag in the Verification and Activity screens. A single decision is final, and `reason` is required when rejecting. The RPC writes `approval_history` and `activity_logs`.
  5. Approval publishes the dataset by default (`is_published = true`). Either role can later unpublish or republish it through `set_published(id, bool)`, which is logged. *(My call.)*
  6. A correction is uploaded as a new dataset with `revision_of` set. The rejected one stays as history. When a revision of an **approved** dataset is approved, the earlier dataset is set to `ARCHIVED` and unpublished in the same transaction, so the map and stats never double-count. *(My call.)*
- **Editing:** rows in `DRAFT` or `REJECTED` datasets can be edited directly by their uploader or by an admin. `APPROVED` rows are read-only, and any change goes through a revision dataset that is reviewed again. This keeps the approval workflow from being bypassed. *(My call.)*
- **Extra MAO attributes:** `plantation_areas.attributes jsonb` holds any fields the MAO data carries that the schema doesn't model (variety, owner, etc.). It is **never** exposed to `anon`, since it may contain personal data covered by the Data Privacy Act. Public popups show only the code, barangay, area, source, and status. *(My call.)*
- **Public access:** the `anon` role reads only through a view or RLS that allows `status = 'APPROVED' AND is_published`. If the admin seeds demo rows (`is_demo = true`, status `MOCK`), the public sees them only when a system setting `show_demo_data` is on, and always badged.

### 6.3 Security rules
- RLS is enabled on every table.
- There is no public sign-up. For v1, accounts are created in the Supabase dashboard and an admin assigns the role in the app. That's my call; an admin "create user" Edge Function can come later.
- The service-role key never appears in frontend code or `.env` files committed to git. `.env.example` holds placeholders only.

### 6.4 Upload validation (client side, then re-checked by DB constraints)
- **Accepted formats:**
  - GeoJSON.
  - CSV, only if it has `latitude`/`longitude` or `wkt` columns. Otherwise it's rejected with a clear message.
  - Zipped shapefile, read with `shpjs`.
  - KML and KMZ, read with `@tmcw/togeojson` and `jszip`.
- **Validation:**
  - Every geometry must be a Polygon or MultiPolygon, valid (`@turf/boolean-valid`), and inside Guindulman.
  - Required fields: `barangay` (matched to a known barangay) and `date_collected`.
  - `area_ha` is computed from the geometry when missing, and flagged when the given value differs from the computed one by more than 10%.
- Before submitting, a preview map plus a table lists per-row errors next to the rows.

### 6.5 Reports (my call)
On-screen reports covering:
- area and record count by barangay (a bar chart plus a table),
- datasets by status,
- dataset details (source, dates, reviewer),
- accuracy assessment (an empty state until real results exist).

Every table has a CSV export. No PDF in v1, since the browser's print view is enough. Demo rows are excluded unless a "include demonstration data" toggle is on, and then they are labeled.

## 7. Visual direction (UI/UX Pro Max)

The skill's automatic design-system query returned an off-target navy "enterprise" palette with Fira Code. I re-ran its color and typography searches and took the closest matches, combined with the student's stated direction:

- **Palette (dark-first):**
  - Charcoal background `#0E1311` and surface `#161D1A`.
  - Deep forest green primary `#1F5C3F`, with `#2E7D55` for hover and focus.
  - Muted earth accent `#8A7350`.
  - Subtle gold accent `#C9A227`, used sparingly for CTAs, active states, and the selected feature.
  - Text: `#F2F1EC`, muted `#A7B0AA`.
  - Demo-data badge in amber `#D9A441` on charcoal, with an icon and text so it never relies on color alone.
  - Light surfaces are used only inside the portal where tables need them.
- **Type:** Playfair Display for cinematic headings (landing only), Inter for all UI and body text, and JetBrains Mono for coordinates and IDs. The skill matched "Classic Elegant" (Playfair + Inter); the mono font is my addition.
- **Map styling:**
  - Barangay lines are thin and warm white at 50% opacity.
  - The municipal outline is gold.
  - Plantation polygons are a muted banana-leaf green fill with a hatched pattern, so they read as illustrative.
  - The selected polygon gets a gold outline.
- **Motion:** GSAP at the skill's "standard" tier: section reveals and staggered cards at 300–450 ms. No overshoot easing on data UI. `prefers-reduced-motion` is respected throughout. One subtle scan-line sweep plays over the hero as the title appears.
- **Rules:**
  - Lucide SVG icons, no emoji.
  - Touch targets of at least 44 px.
  - Visible focus rings.
  - Contrast of 4.5:1 or better.
  - Breakpoints at 375, 768, 1024, and 1440.
  - Use the map's full width on every size.
- No heavy glassmorphism. At most, map panels get a light blur behind solid-ish surfaces.

## 8. Decided by the student vs left to the builder

**Decided by the student:** React (option A). Site and map first, portal second. Everything in their brief: roles, single-reviewer approval, statuses, tables, mock/supabase switch, the "no fake findings" rules, and the visual direction words.

**My calls, which the student can override:** MapLibre, the EOX basemap, HDX boundaries, no Three.js, normal video playback, no public sign-up, dashboard-created accounts, file layout, palette and fonts, and no XLSX in v1.

**Left to the builder:**
- Chart library: use one only if the reports need it, and prefer a light one.
- Exact mock polygon count and shapes.
- Component breakdown and test tooling (Vitest + Testing Library; Playwright for key flows).

**Needs the student's OK at build time:**
- Downloading the HDX boundaries file (about 361 MB for the GDB zip). Barangays are extracted once; only the small Guindulman files are kept.
- Creating the Supabase project in Phase 2.
- `git init` and commits.

## 8b. Demo setup (decided by the student: laptop demo, no date yet)
- The demo runs on the student's laptop with `npm run build` + `npm run preview` (or `npm run dev`). No hosting is needed for v1. A deploy guide (Vercel or Netlify) goes in the final docs as optional.
- **Weak internet must not break the demo:**
  - Fonts are self-hosted through `@fontsource` packages.
  - Boundaries and mock data are local files.
  - If satellite tiles fail to load, the map switches to a plain dark basemap that still shows boundaries and plantations, plus a small "Satellite imagery unavailable offline" note.
  - The video is local.
  - Supabase mode needs internet. Mock mode works fully offline apart from the satellite tiles.
- **No fixed date:** build in phase order, and keep each phase demo-ready. In the portal phase, build the core path first (login → upload → validate → submit → approve/reject → appears on public map). The remaining screens (reports, activity, admin pages) come after.

## 9. Phases

1. **Foundation:** Vite + React scaffold, tokens, layout, nav, video hero, Home.
2. **Public site:** Research, About, Map Viewer with boundaries and mock layers in `mock` mode.
3. **Supabase:** schema, RLS, RPCs, storage, auth, `supabase` adapter.
4. **Portal:** dashboard, records, upload and validation, verification, reports, activity, admin pages.
5. **Testing and security:** unit tests for services and validators, an RLS test script per role, e2e for login, upload, approval, and public visibility, plus responsive checks.
6. **Final verification:** build, lint, tests, and a setup and deployment guide written for a beginner.

The app stays runnable (`npm run dev`) after each phase.
