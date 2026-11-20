# Plantation areas per barangay + banana variety on the map — short design

**Status:** awaiting approval · **Size:** small change (demo data + public map)

## Intent
For the Municipal Agriculturist demo, show that one barangay (e.g. Lombog) can hold **two or more
separate banana plantation areas**, and show **which banana variety** each area grows. Mock
(demonstration) data only for now — it shows how the prototype would work, not real findings.

## Goals
- Regenerated demo data where several barangays (Lombog included) have 2–4 plantation areas.
- Each plantation area has a `variety`: Lakatan, Saba (Cardaba), Latundan or Cavendish.
- Map colours each plantation area (and its zoomed-out dot) by variety, with a legend.
- Each barangay name on the map shows its count: "1 plantation area" / "2 plantation areas".
- Clicking a plantation shows its variety; clicking a barangay lists its plantation areas
  (code, variety, area).

## Non-goals
- Variety in uploads / the database / the portal (follow-up, when real data with varieties exists).
- Reports by variety.

## Anti-goals
- Varieties or counts presented as real. Everything stays labelled *Demonstration data*;
  variety is randomly assigned to sample polygons and says nothing about where varieties grow.

## Approaches (picked: A)
- **A — colour by variety + legend** (picked by the user): variety visible at a glance; costs
  4 colours and a legend.
- B — one colour, variety only on click: simpler map, but variety is hidden until clicked.

## Design
- **Generator** `scripts/generate-mock.mjs` (fixed seed, reproducible): ~32 areas; per-barangay
  maximum raised to 4; Lombog guaranteed ≥ 2; some barangays may have none. Adds `variety`.
  `dashboard-statistics.json` / `plantation-records.json` regenerate from it.
- **Colours** (my call; chosen to stand apart from the gold boundary/selection colour):
  Lakatan green `#7FA650`, Saba orange `#F08A4B`, Latundan pink `#E86FA8`, Cavendish blue
  `#5DADE2`; missing variety ("Not recorded") grey `#9AA0A6` — so Supabase data without a
  variety still draws.
- **Map** (`mapStyle.js`): plantation fill/outline/points use a `match` on `variety`; fill becomes
  a translucent solid colour instead of the single-colour hatch.
- **Legend**: "Plantation areas by variety (demonstration)" with the 4 swatches + labels (text
  and swatch, never colour alone).
- **Barangay labels**: second line with the count, hidden when 0.
- **Info panel**: plantation → new "Variety" row; barangay → "Plantation areas: N" plus a list
  of each area's code, variety and hectares.

## Left to the builder
Exact label styling, list layout in the panel, test fixtures.
