# Homepage hero: map product shot (replaces the 3D hero) — short design

**Status:** awaiting approval · **Size:** small change, folded into redesign phase 1 (branch `redesign-phase1`)
**Amends:** `2026-11-27-premium-redesign-design.md` §3 "Home: the existing 3D Guindulman hero kept".

## Intent
The student no longer likes the 3D homepage. Replace it with a glassy, professional "product shot"
of the real map that reads as a premium AgriTech GIS product.

## Approaches (picked: A)
- **A — map product shot (picked):** text left, a large glass card right showing a 2D satellite view
  of Guindulman with boundaries and plantations, plus a legend and live figures. Light, sharp, instant.
- B — full-bleed satellite background with a floating glass text panel: cinematic, less product-like,
  image soft when stretched.
- C — live Leaflet mini-map: heavy, slow, repeats the Map page.

## Design
- **Layout:** ≥ 1024 px two columns (text | card); below, stacked (text, then card full width).
  Hero height fits content (no forced full screen), header stays transparent over it as now.
- **Text column (unchanged copy):** eyebrow, h1 "Banana Plantation Mapping", lead, gold
  "Explore the Map" + glass "About the System".
- **Map card (`glass--strong`, radius 24):**
  - a slim top bar: "Guindulman, Bohol" and a chip "EOxCloudless 2024 · Sentinel-2";
  - an SVG in Web Mercator from `public/media/guindulman-satellite.json` bounds: the baked satellite
    image clipped to the municipal outline, barangay lines (thin, light), gold municipal outline,
    approved plantation polygons filled by variety (`VARIETIES`, grey for not recorded);
  - hover a barangay: it brightens and its name shows in the card's bottom bar (mouse only;
    the SVG has one accessible name, no 19 tab stops);
  - footer row: live figures — barangays and area km² (calculated from the boundary data, labelled
    so) and the number of plantation areas on the public map, with the demo badge when they are
    demonstration data; a legend of the varieties present.
- **Credits:** the NAMRIA / PSA and EOxCloudless line stays under the card.
- **Loading / failure:** a skeleton card while data loads; if plantations fail, the map shows
  without them; if boundaries fail, the card shows the plain satellite image.
- **Motion:** card fades and rises in once; nothing loops. Off under reduced motion.
- **Removed:** `hero3d/` (Hero3D, scene, drag, geometry and their tests), the pause button, the
  WebGL fallback, the `three` dependency. Hero tests are rewritten to the new behaviour; the kept
  behaviours (title, CTAs, credits, demo badge) keep their tests.

## Constraints
Same as the redesign spec: tokens only, contrast ≥ 4.5:1, no new dependencies, no invented numbers,
demo data always labelled, no horizontal scroll at the six checked sizes.

## Left to the builder
Exact card proportions, stroke widths, legend placement on phones.
