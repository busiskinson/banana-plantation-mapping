# New homepage with a 3D Guindulman background — design

**Status:** builder-checked, awaiting approval · **Size:** project

## Intent and why
The student wants the homepage to look **professional** for the thesis demo to the Municipal
Agriculturist. The full-screen intro video is replaced with a **full-screen, responsive 3D model of
Guindulman** behind the title, built from the project's **official, licensed data**, not the
student's Google Maps screenshot (Google's terms forbid publishing or tracing it). Design guidance comes
from the student's **UI/UX Pro Max** plugin: the "Feature-Rich Showcase" layout and an organic,
nature-inspired style, with earth green and harvest gold. That matches the existing dark theme with
its gold accent.

## Goals
1. **Hero:** full-viewport 3D Guindulman background. On top: eyebrow "GIS-based mapping ·
   Guindulman, Bohol", the H1 "Banana Plantation Mapping", a one-sentence lead, and the buttons
   **Explore the Map** (primary) and **About the System** (ghost).
2. **The 3D model:** a raised tile of the real municipal outline, with these layers:
   - **Top face:** EOxCloudless satellite texture, cropped to the outline.
   - **Sides:** dark extruded walls.
   - **Outline:** a gold municipal outline.
   - **Barangays:** thin light lines.
   - **Plantations:** areas glowing in their **variety colours**, from the data service, so mock or
     supabase mode is respected.
   - **Base:** a soft shadow under the tile, on the dark page background.
3. **Responsive:**
   - **Screen size:** the tile fits every viewport (laptop, projector, tablet, phone) and re-fits on
     resize.
   - **Pointer:** it tilts gently toward the pointer (about ±6°) and turns slowly on its own.
   - **Touch:** dragging rotates it. A tap never blocks scrolling (vertical swipes scroll the page).
4. **Readability:** a left-side dark gradient behind the text (4.5:1 contrast). On phones (<768 px)
   the tile sits behind a stronger, full overlay and is framed lower, below the text.
5. **Sections below the hero:**
   - **What the system does:** 4 cards with Lucide icons (Interactive map, GIS tools, Review
     workflow, Reports).
   - **Study area:** the existing facts: barangay count, area from boundary data, plantation record
     count with the demo badge when the data is demo.
   - **How it works:** 4 steps (Upload → Check → Review → Publish).
   - **Closing call to action:** Explore the Map.
   - The footer stays as it is.
6. **Demo label on the hero:** when any plantation shown is demo data (`is_demo`), a
   `DemoDataBadge` sits beside the hero credits, as on `/map`. *(My call after the builder check.)*
7. **Pause control:** a small **Pause / Play rotation** button (with an `aria-label` and a visible
   focus ring) in the hero's corner, so anyone can stop the motion. It's hidden when
   reduced-motion is on, because the tile is already still then. *(My call: auto-moving content
   longer than 5 s needs a pause control.)*
8. **Plantation set:** the hero uses `getPublicPlantations()`, which means approved and published
   only (the same as `/map`), and the data-mode switch is respected. If loading fails, the tile still
   renders without plantations. *(My call.)*
9. **Credits on the hero:** a small line reading *Boundaries: NAMRIA / PSA via OCHA HDX (CC BY-IGO)
   · Imagery: EOxCloudless 2024 by EOX IT Services GmbH (contains modified Copernicus Sentinel data
   2024)*.

## Non-goals
- Real elevation (terrain hills). It's a later upgrade on the same component.
- Clicking barangays or plantations in the 3D model. The real interactive map is `/map`.
- Changing other pages, the header, or the portal.

## Anti-goals
- Using or tracing Google Maps imagery or screenshots.
- Text that's hard to read over the map, or motion that can't be turned off.
- A slow first paint. The text must appear before the 3D model loads.
- Presenting demo plantations as real. The demo badge rule stays.

## Constraints
- **`three` pinned exactly at `0.187.0`:** the only new runtime dependency. It's loaded **lazily**
  (`React.lazy`), so it isn't in the first bundle.
- **`jpeg-js`** (pure JavaScript) as a **dev** dependency, only for the bake script.
- **Bake script** `scripts/bake-hero-satellite.mjs`:
  - downloads the EOxCloudless 2024 tiles covering the Guindulman bbox at zoom 13 (about 30
    tiles), from the same URL the map uses;
  - stitches them and writes `public/media/guindulman-satellite.jpg` plus a small
    `guindulman-satellite.json` holding its geographic bounds;
  - is run once and committed, so the hero works **offline**.

  The imagery licence is CC BY-NC-SA 4.0 (non-commercial, credit shown).
- **Fallbacks:**
  - **No WebGL:** a static image (the baked satellite image with a CSS gold outline overlay is
    acceptable; my call) plus the same text.
  - **`prefers-reduced-motion`:** no auto-rotate and no pointer tilt, only a static angle.
- **Design tokens:** the existing ones (`tokens.css`): Playfair Display headings, Inter body, and the
  gold accent `#C9A227`. Organic touches (rounded 16–24 px cards, soft shadows, subtle curved
  section divider) follow UI/UX Pro Max.
- **Video:** removed from the homepage. `public/media/hero.mp4`, `hero-poster.jpg` and
  `hero-final.jpg` (used only by the video) are deleted, and the student's original video in the
  project root is untouched. `VideoHero` and its test are removed. `AboutTeaser` is replaced by the
  "What the system does" cards (its wording is reused) and deleted with its styles. *(My calls after
  the builder check.)*

## Approaches (picked)
- **3D: A, raised tile with baked satellite texture** (my recommendation; the student chose the
  full-screen layout and didn't pick B). B, real terrain, is deferred. C, a flat tilted image, was
  dropped.
- **Layout: full-screen 3D background with the text on top** (chosen by the student), made readable
  with a gradient and overlay. The split hero was not chosen.

## Builder notes (starting point)
- **Geometry:** project lng/lat to a local metric plane (equirectangular around Guindulman's centre)
  so the tile isn't stretched. `THREE.Shape` from the municipal ring → `ExtrudeGeometry` (depth ≈ 3%
  of width). The top face uses UVs mapped from the baked image's bounds.
- **Lines:** barangay boundaries as `LineSegments` slightly above the top face. Plantation polygons as
  flat meshes with an emissive material in the variety colour, slightly above the top face.
- **Rendering:** the renderer resizes with a `ResizeObserver`, pixel ratio is capped at 2, and the
  animation loop pauses when the hero is off-screen (`IntersectionObserver`) or the tab is hidden.
  Everything is disposed on unmount.
- **Components:** `src/components/home/Hero3D.jsx` (lazy) + `HeroSection.jsx` (text, gradient,
  fallback) + `FeatureCards.jsx` + `HowItWorks.jsx`. The existing `StudyAreaSection` is reused, minus
  its `BoundarySketch` figure if the hero already shows the shape (the builder decides whether to
  keep it).

- **Builder notes:**
  - "About the System" goes to `/about`.
  - On touch, `touch-action: pan-y` lets a horizontal drag rotate while a vertical swipe scrolls.
  - The header already overlays the hero on `/`.
  - The credits reuse `BOUNDARY_ATTRIBUTION` and `SATELLITE_ATTRIBUTION` from `mapStyle.js`.

## Left to the builder
Exact camera angle and framing per breakpoint, the glow intensity, card copy wording (plain, no
invented claims or statistics), the section-divider shape, and test fixtures. WebGL can't run in
jsdom, so `Hero3D` is mocked in page tests and its pure geometry helpers are unit-tested.
