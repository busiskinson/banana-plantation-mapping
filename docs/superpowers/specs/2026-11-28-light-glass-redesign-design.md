# Light premium glassmorphism redesign (whole site + portal) — design

**Status:** builder-checked, awaiting approval · **Size:** project, built in 2 phases (2 plans, 2 branches, 2 merges)
**Replaces:** the dark direction of `2026-11-27-premium-redesign-design.md` (its non-goal "a light theme" no
longer holds). Everything else in that spec that is not about colour still applies: preserve GIS
functions, data, credits; no invented figures; tests updated, never deleted; each phase gets browser checks
and a fresh reviewer; merge only on the student's OK.

## Intent and why
The student wants the site to look like a **bright, premium commercial AgriTech SaaS product** rather than
a dark one, following their homepage mockup and new background image. White should dominate. The
student will show it to the Municipal Agriculturist and academic evaluators.

## Goals
1. **Colour balance about 50 / 30 / 20:** white and off-white surfaces; forest/emerald green for navigation,
   headings, buttons and identity; gold for highlights, icons, borders, statistics and active states.
   - Palette: white `#FFFFFF`, soft white `#F8FAF7`, glass white `rgba(255,255,255,0.72)`,
     forest `#123D2A`, emerald `#1E7A45`, deep green `#092719`, gold `#D8AD32`, light gold `#F5D76E`.
   - Text: body `#14261C`-ish deep green-black on white; muted text a green-grey that is ≥ 4.5:1 on white
     and on glass white over the background image.
2. **Light glassmorphism:** frosted white glass (blur, semi-transparent white), thin green/gold borders,
   soft green-tinted shadows, rounded corners, subtle emerald glow on key interactive elements only.
3. **Home (follows the mockup):**
   - glass white navigation pill with logo, Home / Map / About (active item a forest-green pill), gold
     "Explore the Map" CTA;
   - hero over the student's background image (`public/media/hero-background.webp`, optimised, with a
     phone crop/position), white frosted overlay behind the text side;
   - headline "Banana / Plantation / Mapping" in heavy sans (Inter 800): "Banana" and "Mapping" in deep
     green, "Plantation" in emerald italic; a small leaf accent;
   - lead text (existing copy), buttons "Explore the Map" (forest green) and **"View Statistics"**
     (white glass) — the latter scrolls to the new statistics section;
   - the existing real map card (satellite clipped to Guindulman, barangay lines, plantations by variety,
     hover names) restyled as a white glass panel. **No fake zoom/locate/layer buttons or mini-map**;
     the whole card links to `/map`;
   - three figure cards: Barangays, Land area km², Plantation areas — green icon discs, gold/deep figures;
   - a glass feature strip: Satellite imagery · GIS analysis · Smart visualization · Support for agricultural
     planning;
   - existing sections restyled (features, study area, how it works, closing CTA);
   - **new `#statistics` section**: plantation areas and area (ha) by variety and by barangay, computed
     from the approved public plantation data (`area_ha` property), labelled "Demonstration data" when the
     data is demo; numbers come only from the data.
4. **About:** same 9 sections and facts, restyled as white glass cards with green icon headers.
5. **Map page:** the satellite map stays the focus; white glass floating panels (search, layers, GIS tools,
   legend, info panel / phone sheet, popups, zoom, scale) with dark text; clear legend swatches for
   imagery, boundaries and plantations. Lighter, simpler page background.
6. **Portal (10 pages + dialogs):** light: white glass sidebar and top bar, active item forest green pill,
   white cards and tables, green primary buttons, gold accents.
7. **Login, 404, footer:** light glass; footer in forest green with gold accents (part of the 30 %).
8. **Interactions:** button hover lift, card elevation, sliding nav indicator, smooth scrolling, mobile
   menu, subtle background effects; all off under reduced motion. Page transitions: a short fade on route
   change only.

## Non-goals
- Changing the stack, map library, data, routes, Supabase.
- A dark theme or theme switch (picked approach A).
- New features beyond the statistics section the student asked for.

## Anti-goals
- Text below 4.5:1 anywhere (gold is never small text on white; it is used for icons, borders, large
  figures on a dark or tinted chip, active underlines).
- Decorative mockups replacing real map data; fake map controls on the home card.
- Busy backgrounds behind text; heavy blur stacks over the moving map.

## Constraints
- No new runtime dependencies (Inter 800 is already in `@fontsource/inter`). Playfair Display is no longer
  used and its imports are removed.
- Background image: copied from the student's file into `public/media/`, served as WebP; hero only on Home
  (lighter versions on other public pages are a CSS gradient, not the photo); `loading`/preload so it does
  not delay the first paint; never used as map imagery.
- Tokens stay the single source: the light palette replaces the dark values in `tokens.css`; hard-coded
  dark `rgb(...)` values left in CSS from the dark design are replaced by tokens.
- Existing class names and markup are kept where possible; tests updated only where markup changes.

## Approaches (picked: A)
- **A — light everywhere, 2 phases** (picked): tokens + components + public pages, then map + portal.
- B — light and dark with a switch: double work and checks; not asked for.
- C — light public, dark portal: inconsistent product.

## Decisions (builder's starting point)
- Semantic tokens: `--surface` (white glass), `--surface-strong`, `--surface-map` (white 0.9 over imagery),
  `--text`, `--text-muted`, `--accent` (gold), `--brand` (forest), `--brand-2` (emerald), `--on-brand`
  (white text on green), plus focus ring in emerald. Token names from the dark design are renamed where the
  meaning changed, with the tests updated.
- Buttons: primary = forest→emerald gradient with white text; secondary = white glass with forest text;
  gold CTA in the header = gold gradient with deep-green text (≥ 4.5:1).
- Demo badge keeps its own colour (darker apricot/amber that passes on white), dashed, icon + text.
- Map JS colours: municipality outline gold stays (on imagery), barangay lines stay light (on imagery);
  selected/hover colours unchanged. Variety colours unchanged.

## Left to the builder
Exact tints and shadow values, background crop for phones, icon choices (lucide), spacing, how the
statistics section lays out its two breakdowns (table or bar list), plan task breakdown.

## Settled after the builder check (my calls)
- **Background image:** the student supplied it in chat (1672×941 WebP, 224 kB: bright sky centre/left,
  banana leaves in the corners, plantation and hills at the bottom). It is copied to
  `public/media/hero-background.webp`. Text sits on the left over a white frosted panel; on phones the
  image is positioned to show the plantation band and the text gets a stronger white overlay. The mockup
  is the layout reference (it is not shipped).
- **Statistics section data:** the same `getPublicPlantations()` the home map card uses (approved data
  only, as on the public map) — no new query. Breakdowns: by variety (`variety`, through
  `varietyLabel`) and by barangay (the `barangay` property), with count and summed `area_ha`. Demo
  label: `DemoDataBadge` when any feature has `is_demo`, same rule as the map card. Loading: the shared
  `LoadingBlock`; empty: "No approved plantation data yet."; failed: an error notice. Layout: two glass
  cards side by side on desktop, stacked on phones; each is a list of bars with the value in mono —
  only barangays that have plantations are listed, sorted by area.
- **Navigation:** stays Home / Map / About plus the gold "Explore the Map" CTA; the Portal link still
  appears when signed in; staff sign-in stays in the footer. Mobile menu as today, restyled light.
- **Tokens and tests:** the contrast test in `tokens.test.js` is rewritten for the light palette (text,
  muted, emerald, button text on green, gold CTA text, demo badge — on white and on glass white composited
  over white and over a mid-green); the old-alias guard stays. Renamed tokens are listed in the plan.
- **Map page:** Leaflet zoom, scale, popups, panels and the phone sheet become white glass with dark text;
  the barangay labels on the imagery keep their white text with a dark halo; no dark vignette. The map's JS
  colours and the home card's clip to Guindulman are unchanged.
- **Old spec carry-over:** motion rules (durations, easing, reduced motion), responsiveness sizes and the
  verification checklist carry over; dark glow, dark scrollbars and dark `color-scheme` do not
  (`color-scheme: light`). Playfair Display is dropped.
- **Between phases:** phase 1 flips the shared tokens, so the map and portal turn light at once. Phase 1
  includes a smoke pass that fixes any unreadable leftovers on the map and portal (as the dark phase 1
  did), so `main` is never broken between merges; phase 2 then does their full restyle.
- **Deep link `/#statistics`:** the home page scrolls to the section when it loads with that hash.
- **Lighter backgrounds:** About, Login, 404, Map and portal use a soft white/green CSS gradient, not the
  photo. No print styles (out of scope).
