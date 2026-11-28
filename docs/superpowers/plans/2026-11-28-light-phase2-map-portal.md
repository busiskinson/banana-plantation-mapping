# Light redesign — Phase 2 (map page + portal) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the map page a clean light mapping-dashboard look (white glass floating panels, modern controls, layer switches with icons, a legend that clearly separates imagery, boundaries and plantations) and give the portal its full light restyle (white glass shell with a green active pill, KPI cards with icons, light tables and forms), then tidy the leftovers of phase 1.

**Architecture:** Mostly CSS on the phase-1 light tokens. Three small markup changes, each tested: icons in the layer list, legend grouped into Imagery / Boundaries / Plantations, and icons on the Overview KPI cards. One guard test forbids the old dark-era gold/apricot/red literals anywhere.

**Tech Stack:** React 19, Leaflet 1.9.4, plain CSS, lucide-react, `@fontsource/inter`, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-11-28-light-glass-redesign-design.md` (Goals 5 and 6, "Settled after the builder check": Map page)

## Global Constraints

- Leaflet, data, layers, interactions, coordinates, routes, the map's JS colours, the variety colours and the credits stay as they are. The satellite imagery stays the focus of `/map`.
- Panels over the live map: `--surface-map` with `--blur-map` (10px), `-webkit-` twin and `@supports` fallback; text ≥ 4.5:1 (already pinned by `tokens.test.js`).
- Barangay names on imagery stay white with a dark halo; `--map-base` stays behind the tiles.
- Touch targets ≥ 44px; no horizontal scroll at 1920×1080, 1280×800, 1024×700, 820×1180, 375×812, 375×667.
- Motion 150 / 250 / 400 ms; off under reduced motion. No new dependencies (removing an unused one is fine).
- Existing tests keep their behaviour; markup changes keep accessible names.
- Branch `light-phase2`. Merge only on the student's OK.

## Review Focus

1. **Layer switches by keyboard and screen reader:** they stay real checkboxes (Space toggles, state announced) even though they look like switches. Pinned in Task 2.
2. **Legend when layers are switched off:** each group appears only when its layer is on; nothing empty is shown. Pinned in Task 2.
3. **Info panel / phone sheet over bright imagery:** dark text on near-opaque white, close button 44px. Checked in Task 6.
4. **Portal tables on phones:** still scroll inside their wrapper with a sticky light header. Checked in Task 6.
5. **Admin pages** (Users, Settings): the light switch and selects readable. Checked in Task 6 (student signs in as admin if possible).

---

### Task 1: Map chrome — light floating panels and controls

**Files:** Modify `src/pages/MapPage.css`; Test `src/styles/components.test.js`

Look: panels are white glass cards (`--surface-map`, `--radius-lg`, soft green shadow, thin `--border`); the search is a white pill with a green search icon and an emerald focus ring; zoom buttons are 44px white rounded squares stacked in a pill, hover tint green; the scale bar a white pill; popups white with a green title; the info panel white with a thin emerald top accent (`box-shadow: inset 0 3px 0 var(--brand-2)`), kind label in emerald caps, rows on soft separators; the phone sheet white with a grabber; the measure chip a white pill with an emerald "Exit"; the credits strip white glass; the loading overlay white veil with the card.

- [ ] **Step 1: Failing tests:**

```js
test('map popups and the info panel have the light dashboard accents', () => {
  const css = read('src/pages/MapPage.css')
  expect(css).toMatch(/\.info-panel\s*\{[^}]*inset 0 3px 0 var\(--brand-2\)/)
  expect(css).toMatch(/\.map-page \.leaflet-bar\s*\{[^}]*border-radius:\s*var\(--radius-pill\)/)
})
```

- [ ] **Step 2: Run** `npx vitest run src/styles/components.test.js` — FAIL.
- [ ] **Step 3: Restyle** `MapPage.css` per the look (keep every selector's layout role and breakpoints).
- [ ] **Step 4: Run** `npx vitest run src/styles src/pages src/components/map` — PASS.
- [ ] **Step 5: Commit** `feat(map): light dashboard panels and controls`

### Task 2: Layer switches with icons; legend in three groups

**Files:** Modify `src/components/map/LayerPanel.jsx`, `src/components/map/MapLegend.jsx`, `src/pages/MapPage.css`; Test `LayerPanel.test.jsx`, `MapLegend.test.jsx`

**Interfaces:**
- `LAYER_OPTIONS` gains `icon` (lucide: `Sprout` plantations, `Hexagon` municipality, `Grid3x3` barangays, `Type` labels, `Satellite` satellite); each row renders the icon `aria-hidden`, then the label, then the checkbox styled as a switch (`.layer-panel__switch` — `appearance: none` on the real `<input type="checkbox">`, emerald when checked, focus ring).
- `MapLegend` renders up to three groups, each an `h3` + list, only when its layer is on: **"Imagery"** (`visibility.satellite`: one item "EOxCloudless 2024 satellite" with a swatch showing a crop of `/media/guindulman-satellite.jpg`), **"Boundaries"** (municipal / barangay, swatches drawn on a `--map-base` chip so the gold and white lines look as on the map), **"Plantation areas by variety (demonstration)"** (unchanged items).

- [ ] **Step 1: Failing tests:**
  - `LayerPanel.test.jsx`: `each layer row has an icon and is still a checkbox` → every `getAllByRole('checkbox')` has an accessible name from the five labels, and its label element contains an `svg[aria-hidden="true"]`; pressing Space on the focused "Satellite imagery" checkbox calls `onToggle('satellite')`.
  - `MapLegend.test.jsx`: `the legend separates imagery, boundaries and plantations` → with all layers on, headings level 3 "Imagery", "Boundaries", "Plantation areas by variety (demonstration)"; with `satellite: false` there is no "Imagery" heading; with municipality and barangays off there is no "Boundaries" heading. Keep the two existing tests.
- [ ] **Step 2: Run** `npx vitest run src/components/map/LayerPanel.test.jsx src/components/map/MapLegend.test.jsx` — FAIL.
- [ ] **Step 3: Implement** markup + CSS (switch, swatches).
- [ ] **Step 4: Run** `npx vitest run src/components/map src/pages` — PASS.
- [ ] **Step 5: Commit** `feat(map): layer switches with icons; legend for imagery, boundaries and plantations`

### Task 3: Portal shell and Overview KPI cards

**Files:** Modify `src/portal/PortalLayout.css`, `src/portal/pages/OverviewPage.jsx/.css`; Test `src/portal/pages/OverviewPage.test.jsx`

Look: top bar white glass with the logo ring as on the public header; sidebar white glass; active link = green gradient pill with white text and icon (like the public nav), hover tint; "Admin" section label in `--accent-ink`; user card white with emerald role text. Overview: KPI cards white glass, each with a green icon disc (`AreaChart`/`Map` area, `CheckCircle2` records, `MapPin` barangays, `Clock` pending, `Database` approved datasets, `XCircle` rejected), value in Inter 800 (`--c-deep`, the first in `--accent-ink`), label muted.

- [ ] **Step 1: Failing test** — `OverviewPage.test.jsx`: `each KPI card has a decorative icon` → every `.stat-card` contains `svg[aria-hidden="true"]` (existing tests unchanged).
- [ ] **Step 2: Run** `npx vitest run src/portal/pages/OverviewPage.test.jsx` — FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx vitest run src/portal` — PASS.
- [ ] **Step 5: Commit** `feat(portal): light shell with green active pill; KPI cards with icons`

### Task 4: Portal pages — light tables, forms, cards; no old literals

**Files:** Modify `src/styles/components.css` (tables, dialogs, notices, chips), `src/portal/pages/*.css`, `src/portal/components/*.css`, `src/pages/ContentPage.css`, `src/components/DemoDataBadge.css`; Test `src/styles/components.test.js`

Look: table wrapper white glass; header `--surface-sunken` with emerald-grey caps; zebra-free rows with soft separators and a green hover tint; dialogs white with a green title and a soft backdrop; upload dropzone white glass with a dashed gold border that turns solid emerald on hover/focus; verification list items white with a green left bar when selected; activity timeline gold dots ringed white; Settings switch emerald when on.

- [ ] **Step 1: Failing test:**

```js
test('no old dark-era gold, apricot or red literals remain', () => {
  for (const f of cssUnder(['src'])) expect(read(f), f).not.toMatch(/rgb\((212 175 55|233 168 107|229 101 79)\b/)
})
```

- [ ] **Step 2: Run** `npx vitest run src/styles/components.test.js` — FAIL.
- [ ] **Step 3: Restyle**; old literals → `rgb(216 173 50 / x)` (gold), `rgb(138 75 0 / x)` (demo amber), `rgb(180 35 24 / x)` (danger).
- [ ] **Step 4: Run** `npx vitest run src/styles src/portal src/components` — PASS.
- [ ] **Step 5: Commit** `feat(portal): light tables, forms and cards; old tints retired`

### Task 5: Phase-1 leftovers

**Files:** Modify `package.json`/`package-lock.json` (`npm uninstall @fontsource/playfair-display`), `src/main.jsx` (`@fontsource/inter/800-italic.css` for the hero's "Plantation"), `src/styles/tokens.test.js` (drop the dark-palette contrast pairs left from the dark design), `src/pages/HomePage.css` + `ContentPage.css` (single `letter-spacing`), `src/components/home/HeroMap.jsx` (drop the barangay `onClick` that the card link overrides; hint text "Hover a barangay to see its name · click to open the map")

- [ ] **Step 1: Failing tests:** in `tokens.test.js`: `package.json has no Playfair font and main.jsx loads Inter 800 italic`; `no dark-palette hex values are left in the token tests` (the file contains no `#080d0a`). In `HeroSection.test.jsx`: the hover hint reads "Hover a barangay to see its name · click to open the map".
- [ ] **Step 2: Run** `npx vitest run src/styles/tokens.test.js src/components/home/HeroSection.test.jsx` — FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx vitest run` — all PASS.
- [ ] **Step 5: Commit** `chore: phase-1 leftovers (fonts, tests, hint)`

### Task 6: Verification

- [ ] **Step 1:** `npx vitest run` all PASS; `npm run lint` clean; `npm run build` OK.
- [ ] **Step 2: Browser `/map`** at the six sizes: no horizontal scroll; panels, legend groups, switches (keyboard Space), popups, info panel + phone sheet, measure chip, zoom; imagery on and off (dark base still shows lines).
- [ ] **Step 3: Browser portal** (student signs in; admin if possible): all pages at 1280×800 and 375×812 — shell, active pill, KPI icons, tables scroll inside, dialogs, upload, verification, activity, settings switch.
- [ ] **Step 4:** Fresh final reviewer with this Review Focus; one fix pass; offer the merge.
