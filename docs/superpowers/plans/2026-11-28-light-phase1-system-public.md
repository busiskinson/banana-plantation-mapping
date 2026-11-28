# Light redesign — Phase 1 (light system + public site) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Switch the whole site to the light white / green / gold glass system and redesign the public pages (header, hero with the student's background, statistics section, home sections, About, Login, 404, footer) after the student's mockup; the map and portal become readable light versions now and get their full restyle in phase 2.

**Architecture:** `tokens.css` gets a light raw palette and new semantic tokens; one sweep replaces every dark-era token and hard-coded dark colour across all CSS with those semantic tokens (so nothing on `main` is left unreadable). Then the public components are restyled, the hero is rebuilt to the mockup, and a new statistics section reads the same public plantation data as the home map card.

**Tech Stack:** React 19, Vite 8, plain CSS, `@fontsource/inter` (800 already installed), lucide-react, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-11-28-light-glass-redesign-design.md`

## Global Constraints

- Palette exact: white `#FFFFFF`, soft white `#F8FAF7`, glass white `rgba(255,255,255,0.72)`, forest `#123D2A`, emerald `#1E7A45`, deep green `#092719`, gold `#D8AD32`, light gold `#F5D76E`.
- About 50 % white surfaces, 30 % green (nav, headings, buttons, footer), 20 % gold (icons, borders, figures, active states).
- Text ≥ 4.5:1 everywhere, checked by `tokens.test.js`. Gold is never small text on white; gold-coloured text uses `--accent-ink`.
- Motion 150 / 250 / 400 ms, `cubic-bezier(.22,1,.36,1)`, all off under reduced motion. `color-scheme: light`.
- No new dependencies; Playfair Display imports removed; headings use Inter 800/700.
- Background photo only on the Home hero (`public/media/hero-background.webp`); other pages use a CSS gradient. Never used as map imagery.
- GIS behaviour, data, routes, credits and the map's JS colours unchanged. No invented figures; demo data always labelled.
- Branch `light-phase1`. Merge only on the student's OK.

## Review Focus

1. **Text over the background photo on phones** (375×667): the hero text panel stays ≥ 4.5:1 wherever the photo shows through. Checked in Task 7 with computed colours.
2. **Map and portal on `main` after this phase** (they only get the token sweep): every panel, table, dialog and form readable. Pinned by Task 2's guard test; smoke-checked in Task 7.
3. **No plantation data, or demo-only data** in the statistics section: clear empty message; demo badge present. Pinned in Task 5.
4. **`/#statistics` opened from another page**: lands on the section. Pinned in Task 5.
5. **Keyboard on the home map card** (now a link): one tab stop with a clear name, visible focus ring. Pinned in Task 4.

---

### Task 1: Light tokens, contrast test, fonts

**Files:** Modify `src/styles/tokens.css`, `src/styles/global.css`, `src/main.jsx`; Test `src/styles/tokens.test.js`

**Interfaces — produces:**
- Raw: `--c-white #FFFFFF`, `--c-soft #F8FAF7`, `--c-forest #123D2A`, `--c-emerald #1E7A45`, `--c-deep #092719`, `--c-gold #D8AD32`, `--c-gold-light #F5D76E`, `--c-ink` (body text, deep green-black), `--c-muted` (green-grey), `--c-amber` (demo, dark enough for white), `--c-red` (danger text).
- Semantic: `--bg`, `--surface` (`rgba(255,255,255,0.72)`), `--surface-strong` (0.9 white), `--surface-solid` (`#FFFFFF`), `--surface-sunken` (soft white), `--surface-map` (white 0.92), `--border` (forest at ~0.14), `--border-strong`, `--border-gold` (gold 0.45), `--highlight` (white inset), `--text`, `--text-muted`, `--brand` (forest), `--brand-2` (emerald), `--on-brand` (white), `--accent` (gold), `--accent-ink` (dark gold for text on white), `--success` (emerald), `--danger`, `--demo`, `--grad-brand` (forest→emerald), `--grad-cta` (light gold→gold), `--cta-ink` (deep green), `--glow-brand`, `--shadow-1/2/3` (green-tinted), `--focus-ring` (emerald), `--blur-chrome`, `--blur-map`; radii, motion, spacing, typography kept (`--font-display` → Inter).
- Removed: `--c-bg`, `--c-green-2`, `--c-lime`, `--c-text`, `--c-cta-ink`, `--c-apricot`, `--accent-2`, `--surface-glass`, `--surface-glass-strong`, `--glass-border`, `--glass-highlight`, `--glow-gold`, `--glow-lime`.

- [ ] **Step 1: Failing tests** — rewrite `tokens.test.js` for the light palette (keep `usesOf`, the alias guard and the regex-coverage test):
  - `raw palette matches the spec exactly` → the eight spec hexes above.
  - `contrast` `test.each` (≥ 4.5): text on white; text on soft white; muted on white; muted on `over([255,255,255,0.72], '#1E7A45')` (glass over green imagery); muted on `over([255,255,255,0.92], '#000000')` (map panel over dark imagery); emerald on white; white on forest; white on emerald; cta-ink on gold; cta-ink on light gold; accent-ink on white; demo on white; danger on white.
  - `the font for headings is Inter, Playfair is gone`: `raw('--font-display')` starts with `'Inter'`; `src/main.jsx` has `@fontsource/inter/800.css` and no `playfair`.
- [ ] **Step 2: Run** `npx vitest run src/styles/tokens.test.js` — FAIL.
- [ ] **Step 3: Implement** tokens (choose `--c-ink`, `--c-muted`, `--c-amber`, `--c-red`, `--accent-ink` values that pass); `global.css`: body `--bg` with a soft white/green CSS gradient, `color-scheme: light`, text `--text`; `main.jsx` font imports.
- [ ] **Step 4: Run** the test — PASS.
- [ ] **Step 5: Commit** `feat(design): light palette, tokens and Inter headings`

### Task 2: Sweep every stylesheet onto the light tokens

**Files:** Modify every `src/**/*.css` that uses a removed token or a dark literal (today: `components.css`, `MapPage.css`, `SiteHeader.css`, `PortalLayout.css`, `HomePage.css`, `HeroSection.css`, `ContentPage.css`, `global.css`, `UsersPage.css`, `SettingsPage.css`, `VerificationPage.css`, `DrawPanel.css`, `DrawMap.css`, `StatusBadge.css`, `DemoDataBadge.css`, and any other the guard finds); Test `src/styles/components.test.js`

Mapping: dark glass fills → `--surface` / `--surface-strong` / `--surface-map`; dark solid fills (`--c-forest`, `--c-bg` as fills) → `--surface-solid` / `--surface-sunken`; `rgb(245 245 245 / x)` hairlines and hover tints → `--border` or `rgb(18 61 42 / x)`; lime → `--success` / `--brand-2`; focus → `--focus-ring`; gold text → `--accent-ink`; CTA ink → `--cta-ink`; dark scrims → white scrims. Buttons: `btn-primary` = `--grad-brand` + `--on-brand`; `btn-secondary` = white glass + `--brand` text + `--border`; new `btn-gold` = `--grad-cta` + `--cta-ink` (header CTA).

- [ ] **Step 1: Failing test** (in `components.test.js`):

```js
test('no dark-era tokens or dark literal colours remain in any stylesheet', () => {
  const dark = /var\(--(c-bg|c-green-2|c-lime|c-text|c-cta-ink|c-apricot|accent-2|surface-glass|surface-glass-strong|glass-border|glass-highlight|glow-gold|glow-lime)\)|rgb\((8 13 10|8 18 13|16 37 26|4 8 6|245 245 245|183 229 50)/
  for (const f of cssUnder(['src'])) expect(read(f), f).not.toMatch(dark)
})
test('buttons: green primary with white text, white glass secondary, gold CTA', () => {
  const css = read('src/styles/components.css')
  expect(css).toMatch(/\.btn-primary\s*\{[^}]*var\(--grad-brand\)[^}]*var\(--on-brand\)/)
  expect(css).toMatch(/\.btn-gold\s*\{[^}]*var\(--grad-cta\)[^}]*var\(--cta-ink\)/)
})
```

  Update the existing component tests that name removed tokens (`--surface-map`, `--c-forest` selects, etc.) to the new names.
- [ ] **Step 2: Run** `npx vitest run src/styles` — FAIL.
- [ ] **Step 3: Sweep** per the mapping.
- [ ] **Step 4: Run** `npx vitest run` — all PASS.
- [ ] **Step 5: Commit** `refactor(design): every stylesheet on the light tokens`

### Task 3: Light header and footer

**Files:** Modify `SiteHeader.css`, `SiteFooter.jsx/.css`, `SiteHeader.jsx` (CTA class `btn-gold`); Test `SiteHeader.test.jsx` (existing tests keep passing)

Look: the header is a floating white glass bar (rounded, inset from the edges on desktop) with logo + two-line title; the nav sits in a white pill; the sliding indicator becomes a **forest-green pill behind the active link** (active link text white); CTA "Explore the Map" gold. Mobile menu: white glass panel. Footer: forest-green band, white text, gold headings/links on hover, credits unchanged.

- [ ] **Step 1: Failing test** — in `SiteHeader.test.jsx`: `test('the header call to action is the gold button', …)` → `getByRole('link', { name: 'Explore the Map' })` has class `btn-gold`.
- [ ] **Step 2: Run** `npx vitest run src/components/layout` — FAIL.
- [ ] **Step 3: Implement** markup class + CSS.
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat(design): light glass header with green pill indicator; green footer`

### Task 4: Hero after the mockup

**Files:** Use `public/media/hero-background.webp` (the student's background, already added with this plan); Modify `HeroSection.jsx/.css`, `HeroMap.jsx`; Test `HeroSection.test.jsx`

**Interfaces:** h1 markup `<span class="hero__w1">Banana</span> <span class="hero__w2">Plantation</span> <span class="hero__w3">Mapping</span>` (accessible name stays "Banana Plantation Mapping"); actions: "Explore the Map" (`btn-primary`, `/map`) and "View Statistics" (`btn-secondary`, `href="#statistics"`); the map SVG wrapped in `<Link to="/map" aria-label="Open the interactive map" className="hero-map__open">`; feature strip `<ul aria-label="What the system offers">` with four items (Satellite imagery, GIS analysis, Smart visualization, Support for agricultural planning).

Look: hero background = the photo (`object-position` tuned; phones show the plantation band), a white frosted panel behind the text column, eyebrow pill with leaf icon "GIS-BASED MAPPING | GUINDULMAN, BOHOL" (forest + emerald); headline Inter 800, "Plantation" emerald italic; map card white glass, three figure cards with green icon discs and gold/deep figures; feature strip white glass with gold/green icons.

- [ ] **Step 1: Failing tests** (keep the existing hero tests; update the "About the System" CTA test to "View Statistics"):
  - `View Statistics jumps to the statistics section` → link "View Statistics" `href` ends with `#statistics`.
  - `the map card opens the interactive map` → `getByRole('link', { name: 'Open the interactive map' })` has `href` `/map` and contains the `img` "Map of Guindulman…".
  - `the feature strip names the four strengths` → list "What the system offers" has the four item texts.
  - `the hero uses the student background image` → `section.hero` style or a child `img`/CSS var references `/media/hero-background.webp` (use a `<img className="hero__bg" src=… alt="" fetchpriority="high">` so it is testable and responsive).
- [ ] **Step 2: Run** `npx vitest run src/components/home` — FAIL.
- [ ] **Step 3: Implement**; copy the image.
- [ ] **Step 4: Run** `npx vitest run src/components/home src/pages/HomePage.test.jsx` — PASS.
- [ ] **Step 5: Commit** `feat(home): hero after the mockup on the student background`

### Task 5: Statistics section

**Files:** Create `src/components/home/plantationStats.js` (+ `.test.js`), `src/components/home/StatisticsSection.jsx` (+ `.test.jsx`, `.css`); Modify `src/pages/HomePage.jsx` (+ test)

**Interfaces:**
- `summarize(features) → { total: { count, ha }, byVariety: Array<{ name, color, count, ha }>, byBarangay: Array<{ name, count, ha }>, isDemo: boolean }` — variety via `varietyLabel`/`varietyColor`; barangay from `properties.barangay`; `ha` = sum of `area_ha` (rounded to 2 dp for display only); both lists sorted by `ha` desc; barangays without plantations are not listed.
- `<StatisticsSection />` — `section#statistics` with h2 "Plantation statistics"; loads `getPublicPlantations()`; loading → `LoadingBlock`; empty → "No approved plantation data yet."; error → `notice notice--error`; data → totals, "By variety" and "By barangay" bar lists (bar width ∝ ha), `DemoDataBadge` when `isDemo`.
- `HomePage`: renders `StatisticsSection` after the hero; on mount, if `location.hash === '#statistics'`, scrolls that section into view.

- [ ] **Step 1: Failing tests:**
  - `plantationStats.test.js`: with three features (two Lakatan in Bato 1.2 + 0.8 ha, one Saba in Basdio 2.5 ha) → `total {count:3, ha:4.5}`, `byVariety[0]` Saba 2.5, Lakatan count 2 ha 2.0; `byBarangay` Basdio then Bato; a feature without variety → "Not recorded"; `isDemo` true iff any `is_demo`.
  - `StatisticsSection.test.jsx` (mock `getPublicPlantations`): fixtures → heading, a list "By variety" with each fixture variety, demo badge; empty collection → "No approved plantation data yet."; rejection → alert; while pending → `role=status`.
  - `HomePage.test.jsx`: `opening /#statistics scrolls to the statistics section` — mock `Element.prototype.scrollIntoView`, render at `/#statistics`, expect it called on `#statistics`.
- [ ] **Step 2: Run** `npx vitest run src/components/home src/pages/HomePage.test.jsx` — FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat(home): plantation statistics section from approved data`

### Task 6: Home sections, About, Login, 404 in the light style

**Files:** Modify `FeatureCards.css`, `HowItWorks.css`, `HomePage.css`, `ContentPage.css`, `AboutPage.jsx` (lucide icon per section h2, `aria-hidden`), `LoginPage.css`, `NotFoundPage.css`; Test `AboutPage.test.jsx`

Look: white glass cards with green icon discs and gold accents; section titles Inter 800 forest; How it works step numbers gold on deep green discs; closing CTA band forest gradient with white text and the gold button; About section cards with an icon disc beside each h2; Login and 404 white glass cards on the gradient.

- [ ] **Step 1: Failing test** — `AboutPage.test.jsx`: `every About section heading has a decorative icon` → each `h2` contains an `svg[aria-hidden="true"]` (the existing heading-order test keeps passing since the icon adds no text).
- [ ] **Step 2: Run** `npx vitest run src/pages` — FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx vitest run src/pages src/components` — PASS.
- [ ] **Step 5: Commit** `feat(design): light home sections, About, Login and 404`

### Task 7: Verification

- [ ] **Step 1:** `npx vitest run` all PASS; `npm run lint` clean; `npm run build` OK.
- [ ] **Step 2: Browser** at 1920×1080, 1280×800, 1024×700, 820×1180, 375×812, 375×667: Home (hero vs. mockup, text contrast over the photo via computed colours, View Statistics scroll, `/#statistics` from `/about`, map card link + focus ring), About, Login, 404; no horizontal scroll.
- [ ] **Step 3: Smoke** `/map` and `/portal` (student signs in): everything readable; note visual gaps for phase 2.
- [ ] **Step 4:** Fresh final reviewer with this Review Focus; one fix pass; offer the merge.
