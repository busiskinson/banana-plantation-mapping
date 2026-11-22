# Homepage 3D Guindulman Hero Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the homepage video with a full-screen, responsive 3D Guindulman (Three.js, official boundaries + baked EOx imagery + approved plantations) behind the title, plus feature, study-area and how-it-works sections.

**Architecture:** A bake script stores one satellite image + bounds in `public/media/`. Pure geometry helpers (projection, UVs, tile maths) are unit-tested; `Hero3D` (lazy-loaded Three.js) renders them; `HeroSection` owns text, credits, demo badge, pause button and the no-WebGL fallback.

**Tech Stack:** React 19, Vite, three 0.187.0, jpeg-js (dev), Turf, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-22-homepage-3d-hero-design.md`

## Global Constraints
- `three` exactly `0.187.0` (runtime, lazy-loaded); `jpeg-js` dev-only.
- Data only from `getBoundaries()` and `getPublicPlantations()`; imagery only EOxCloudless 2024 (`SATELLITE_TILES`), credits from `BOUNDARY_ATTRIBUTION` / `SATELLITE_ATTRIBUTION`. No Google imagery.
- Copy: eyebrow `GIS-based mapping · Guindulman, Bohol`, H1 `Banana Plantation Mapping`, buttons `Explore the Map` (→ `/map`) and `About the System` (→ `/about`).
- Pointer tilt ±6°; pixel ratio ≤ 2; loop paused off-screen / hidden tab; reduced motion → static, no pause button.
- Pause button labels: `Pause rotation` / `Play rotation` (aria-pressed).
- Delete `public/media/hero.mp4`, `hero-poster.jpg`, `hero-final.jpg`, `VideoHero*`, `AboutTeaser*`; keep the root original video.

## Review Focus
1. Text contrast over the brightest satellite area at 375 px and 1920 px (browser check, Task 5).
2. Vertical swipe on phones scrolls the page, never trapped by the canvas (`touch-action: pan-y`, Task 3 + browser check).
3. Unmount/remount (navigating away and back) leaves no running loop or WebGL context leak (Task 3 test: dispose called; browser check of console warnings).
4. No-WebGL browsers see the fallback image and all text (Task 4 test).
5. Supabase mode with zero approved plantations still renders the tile (Task 3/4 tests with empty data).

---

### Task 1: Bake the hero satellite image
**Files:** Create `scripts/lib/tiles.mjs`, `scripts/lib/tiles.test.js`, `scripts/bake-hero-satellite.mjs`; output `public/media/guindulman-satellite.jpg`, `public/media/guindulman-satellite.json`; `package.json` devDependency `jpeg-js`.
**Interfaces (Produces):** `lngLatToTile(lng, lat, z) → {x, y}` (integers, Web Mercator XYZ); `tileBoundsLngLat(x, y, z) → [west, south, east, north]`; JSON `{ bounds: [w,s,e,n], projection: 'EPSG:3857', zoom: 13, width, height, attribution }`.
- [ ] **Step 1: Tests** (`scripts/lib/tiles.test.js`, include path in vitest via existing config if needed): `lngLatToTile(124.48, 9.77, 13)` equals the tile `{x: 6928, y: 3872}` used by the map today (verify with `Math.floor` maths); `tileBoundsLngLat` of that tile contains (124.48, 9.77); bounds of tile (0,0,0) ≈ `[-180, -85.0511, 180, 85.0511]`.
- [ ] **Step 2: Run** `npx vitest run scripts/lib` → FAIL.
- [ ] **Step 3: Implement** helpers; `npm i -D jpeg-js --save-exact`; script: municipality bbox (+3 % margin) → tile range at z13 → fetch each tile (sequential, User-Agent generic) → decode with jpeg-js → stitch into one RGBA buffer → encode JPEG quality 85 → write jpg + json.
- [ ] **Step 4: Run** tests → PASS; run `node scripts/bake-hero-satellite.mjs` once; check image opens and is < 3 MB.
- [ ] **Step 5: Commit** `feat: baked EOx satellite image for the homepage 3D hero`.

### Task 2: Geometry helpers
**Files:** Create `src/components/home/hero3d/geometry.js`, `geometry.test.js`.
**Interfaces (Produces):** `makeProjector(bbox) → (lng, lat) → [x, y]` (metres from bbox centre, equirectangular with cos(lat0)); `outerRings(feature) → Array<Array<[lng,lat]>>` (Polygon/MultiPolygon outer rings); `mercatorUV(lng, lat, imageBounds) → [u, v]` (Web Mercator, v=0 bottom); `fitScale(width, height, aspect) → number`.
- [ ] **Step 1: Tests:** projector maps bbox centre → [0,0], east edge positive x, north positive y, 0.01° lng at lat 9.77 ≈ 1096 m; `outerRings` of the real municipality returns ≥ 1 ring with first == last; `mercatorUV` at image SW corner → [0,0], NE → [1,1], centre lat v is NOT 0.5 linear (mercator) but within (0.49, 0.51) for this small area; `fitScale` larger for wider aspect.
- [ ] **Step 2: Run** `npx vitest run src/components/home/hero3d` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: geometry helpers for the 3D Guindulman`.

### Task 3: Hero3D (Three.js scene)
**Files:** Create `src/components/home/hero3d/Hero3D.jsx`, `Hero3D.test.jsx`; `package.json` add `three@0.187.0`.
**Interfaces:** Consumes Task 2 helpers, Task 1 JSON/JPG, `varietyColor`. Produces default export `Hero3D({ boundaries, plantations, paused, reducedMotion, onUnsupported })` rendering a `<div class="hero3d">` with a canvas; calls `onUnsupported()` if WebGL can't start.
- [ ] **Step 1: Tests** (jsdom has no WebGL): with `HTMLCanvasElement.prototype.getContext` returning null → `onUnsupported` called once and no throw; unmount after that leaves no error. Pure scene-builder `buildScene({boundaries, plantations, imageMeta})` (exported from `hero3d/scene.js`) returns groups named `tile`, `barangays`, `plantations`; plantations group has one mesh per feature with emissive colour = `varietyColor(variety)`; empty plantations → empty group, still a tile.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** — `ExtrudeGeometry` from projected outer ring(s); top-face UVs via `mercatorUV`; texture `public/media/guindulman-satellite.jpg`; gold outline `LineLoop`; barangay `LineSegments`; plantations as flat emissive meshes; soft shadow plane; `ResizeObserver` resize + camera refit; pointer tilt (±6°, eased), auto-rotate unless `paused || reducedMotion`; pointer drag rotates (horizontal), canvas `touch-action: pan-y`; `IntersectionObserver` + `visibilitychange` pause the loop; full dispose on unmount.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: Hero3D Three.js scene`.

### Task 4: Homepage sections and wiring
**Files:** Create `src/components/home/HeroSection.jsx/.css`, `FeatureCards.jsx/.css`, `HowItWorks.jsx/.css`, tests `HeroSection.test.jsx`, `HomePage.test.jsx`; Modify `src/pages/HomePage.jsx/.css`, `src/components/home/StudyAreaSection.jsx` (drop `BoundarySketch` figure if redundant — builder's choice, ledger it); Delete `VideoHero.jsx/.css/.test.jsx`, `AboutTeaser.jsx`, `public/media/hero.mp4`, `hero-poster.jpg`, `hero-final.jpg`.
**Interfaces:** `HeroSection()` lazy-imports `Hero3D`; loads data via services; shows fallback `<img src="/media/guindulman-satellite.jpg" alt="Satellite view of Guindulman (EOxCloudless)">` when unsupported.
- [ ] **Step 1: Tests** (Hero3D mocked): H1 `Banana Plantation Mapping`, eyebrow text, links `Explore the Map`→`/map`, `About the System`→`/about`; credits contain `NAMRIA / PSA` and `EOxCloudless`; `DemoDataBadge` shown when a plantation `is_demo`, not when none; pause button toggles `aria-pressed` and label `Pause rotation`/`Play rotation`; with reduced motion no pause button; when the mock calls `onUnsupported`, fallback img present and text still present. HomePage: 4 feature cards (`Interactive map`, `GIS tools`, `Review workflow`, `Reports`), 4 steps (`Upload`, `Check`, `Review`, `Publish`), study-area heading, closing `Explore the Map` link; no `video` element.
- [ ] **Step 2: Run** `npx vitest run src/components/home src/pages/HomePage.test.jsx` → FAIL.
- [ ] **Step 3: Implement** (tokens + organic styling per spec; left gradient scrim; phone overlay; reveal animations reuse `useScrollReveal`).
- [ ] **Step 4: Run** → PASS; grep no remaining imports of VideoHero/AboutTeaser.
- [ ] **Step 5: Commit** `feat: new homepage with 3D Guindulman background`.

### Task 5: Verify and document
- [ ] Full suite, lint, build (check `three` is in a separate lazy chunk).
- [ ] Browser: 1920×1080, 1280×800, 1024×700, 768×1024, 375×812 — text readable, tile framed, tilt follows pointer, pause works, reduced-motion emulation static, offline (block EOx) still shows the baked texture, navigate away/back no console errors.
- [ ] README: replace hero-video notes (Where things live, Demo-day checklist "Skip intro"), add bake-script instructions and the 3D hero description.
- [ ] Commit `docs: homepage 3D hero`.
