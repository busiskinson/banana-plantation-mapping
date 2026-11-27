# Premium redesign — Phase 1 (foundation + public site) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** New dark-glass design system (tokens + shared components) applied site-wide, and the public pages (header, footer, Home, About, Login, 404, demo badge) redesigned on it.

**Architecture:** Three CSS layers: `tokens.css` (raw palette → semantic tokens, old names aliased) → new `components.css` (primitives; the only home of `btn`, `field`, `notice`) → page/component CSS (layout only, tokens only). Markup changes are small: a sliding nav indicator and Escape-to-close in `SiteHeader`, a rewritten About content model, a 404 class. Everything else is CSS.

**Tech Stack:** React 19 + Vite 8, plain CSS, lucide-react, Vitest + Testing Library (jsdom, `css: false`), oxlint.

**Spec:** `docs/superpowers/specs/2026-11-27-premium-redesign-design.md`

## Global Constraints

- Palette exact: bg `#080D0A`, forest `#06140D`, secondary green `#10251A`, lime `#B7E532`, gold `#D4AF37`, light gold `#F5D76E`, text `#F5F5F5`, muted `#A7B2A9`.
- Glass: fill `rgb(16 37 26 / 0.55)`, strong `rgb(16 37 26 / 0.78)`, blur 16px (chrome) / 10px (over map), border `rgb(245 245 245 / 0.08)`, top hairline `rgb(255 255 255 / 0.06)`.
- Gold glow `0 0 0 1px rgb(212 175 55 / .35), 0 8px 32px rgb(212 175 55 / .12)`. Gold CTA `linear-gradient(135deg, #F5D76E, #D4AF37)` with text `#1A1405`.
- Radii 8 / 12 / 16 / 24px + pill. Motion 150 / 250 / 400ms, `cubic-bezier(.22,1,.36,1)`; all motion off under `prefers-reduced-motion: reduce`.
- Demo badge: dashed outline, muted apricot `#E9A86B`, always flask icon + "Demonstration data" text.
- Every `backdrop-filter` has `-webkit-backdrop-filter` and an `@supports not (backdrop-filter: blur(1px))` fallback to the strong fill.
- Text contrast ≥ 4.5:1 everywhere. No new runtime dependencies. Fonts unchanged (Playfair Display, Inter, JetBrains Mono).
- Do not touch Leaflet logic, map JS colours (`mapStyle.js`, `MapView.jsx`, `DrawMap.jsx`, `PreviewMap.jsx`), data, routes, Supabase. Variety colours unchanged.
- Credits (NAMRIA / PSA via OCHA HDX CC BY-IGO; EOxCloudless, EOX IT Services GmbH, modified Copernicus Sentinel data 2024, CC BY-NC-SA 4.0) stay visible where they are now.
- No invented statistics, accuracy figures or findings. Existing tests updated to the same behaviour, never deleted to pass.
- Work on branch `redesign-phase1`. Merge only on the student's OK.

## Review Focus

1. **Browser without `backdrop-filter`** (older Firefox ESR, some Android WebViews): glass panels must fall back to the strong fill so text stays ≥ 4.5:1. Pinned by Task 1 (contrast computed on the 0.55 fill composited over bg) and Task 2 (fallback rule present).
2. **Pages with no active nav link** (`/login`, `/portal/*` redirect, 404): the sliding indicator must not sit stuck at the left edge with 0 width. Pinned in Task 3.
3. **Mobile menu left open**: Escape must close it and return focus to the toggle; navigating closes it (existing). Pinned in Task 3.
4. **Reduced motion**: nav slide, button lift, reveal and menu animation must not move. Pinned in Task 2 (reduced-motion block test) and checked in Task 7.
5. **Transparent header over the 3D hero / still image**: nav text must stay readable before scrolling. Checked in Task 7 at all sizes (a text shadow + top scrim, not a guess).

---

### Task 1: Tokens v2 + contrast test

**Files:**
- Modify: `src/styles/tokens.css`
- Modify: `src/styles/global.css` (body ambient background, `--focus-ring`)
- Test: `src/styles/tokens.test.js`

**Interfaces:**
- Produces (CSS custom properties every later task uses):
  - raw: `--c-bg #080D0A`, `--c-forest #06140D`, `--c-green-2 #10251A`, `--c-lime #B7E532`, `--c-gold #D4AF37`, `--c-gold-light #F5D76E`, `--c-text #F5F5F5`, `--c-muted #A7B2A9`, `--c-apricot #E9A86B`, `--c-cta-ink #1A1405`
  - semantic: `--surface-glass`, `--surface-glass-strong`, `--glass-border`, `--glass-highlight`, `--blur-chrome: 16px`, `--blur-map: 10px`, `--accent` (gold), `--accent-2` (lime), `--success` (lime), `--glow-gold`, `--glow-lime`, `--grad-cta`, `--radius-sm 8px`, `--radius 12px`, `--radius-lg 16px`, `--radius-xl 24px`, `--radius-pill 999px`, `--shadow-1/2/3`, `--dur-fast 150ms`, `--dur 250ms`, `--dur-slow 400ms`, `--ease-out`
  - aliases kept (now pointing at the new palette): `--bg`, `--surface` (`#10251A`), `--surface-2`, `--border`, `--primary`, `--primary-hover`, `--gold`, `--demo` (`#E9A86B`), `--text`, `--text-muted`, `--danger` (unchanged `#e5654f`), `--plantation` (unchanged `#7fa650`), `--earth`, `--focus-ring` (lime ring)
  - `--shadow` kept as alias of `--shadow-2`.

- [ ] **Step 1: Write the failing test** `src/styles/tokens.test.js`. It reads `tokens.css` with `fs`, parses `--name: #hex` pairs, and computes WCAG contrast (helpers `hex()`, `luminance()`, `ratio()`, `over(rgba, bgHex)` for compositing live in the test file).

```js
test('raw palette matches the spec exactly', () => {
  expect(tok('--c-bg')).toBe('#080d0a'); expect(tok('--c-gold')).toBe('#d4af37')
  expect(tok('--c-lime')).toBe('#b7e532'); expect(tok('--c-text')).toBe('#f5f5f5')
  expect(tok('--c-muted')).toBe('#a7b2a9'); expect(tok('--c-apricot')).toBe('#e9a86b')
})
test('old names alias the new palette', () => {
  expect(raw('--gold')).toBe('var(--c-gold)'); expect(raw('--bg')).toBe('var(--c-bg)')
  expect(raw('--text-muted')).toBe('var(--c-muted)'); expect(raw('--demo')).toBe('var(--c-apricot)')
})
test.each([
  ['text on bg', '#f5f5f5', '#080d0a'],
  ['muted on bg', '#a7b2a9', '#080d0a'],
  ['muted on secondary green', '#a7b2a9', '#10251a'],
  ['muted on glass 0.55 over bg', '#a7b2a9', over([16, 37, 26, 0.55], '#080d0a')],
  ['cta ink on gold', '#1a1405', '#d4af37'],
  ['cta ink on light gold', '#1a1405', '#f5d76e'],
  ['gold on bg', '#d4af37', '#080d0a'],
  ['lime on bg', '#b7e532', '#080d0a'],
  ['apricot on bg', '#e9a86b', '#080d0a'],
  ['danger on secondary green', '#e5654f', '#10251a'],
])('%s is at least 4.5:1', (_n, fg, bg) => expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5))
```

- [ ] **Step 2: Run** `npx vitest run src/styles/tokens.test.js` — expected FAIL (`--c-bg` missing).
- [ ] **Step 3: Rewrite `tokens.css`** with the Interfaces block's names and the Global Constraints' values; keep typography, spacing, `--header-h`, `--content-w`. In `global.css` give `body` the ambient background: `var(--c-bg)` plus two fixed CSS radial gradients (forest top-left, faint gold `rgb(212 175 55 / .06)` top-right), `background-attachment: fixed`. If the danger pair fails, lighten `--danger` only for text use via a new `--danger-text` and use it in Task 2's notice; the map's `#e5654f` stays.
- [ ] **Step 4: Run** the test — PASS. Run `npx vitest run` — all existing tests PASS.
- [ ] **Step 5: Commit** `feat(design): tokens v2 palette, glass, motion; old names aliased`

### Task 2: Shared components (`components.css`)

**Files:**
- Create: `src/styles/components.css`
- Modify: `src/main.jsx` (import after `global.css`)
- Modify: `src/styles/global.css` (remove `.btn*`, move them out)
- Modify: `src/pages/LoginPage.css`, `src/portal/pages/AccountPage.css`, `src/portal/pages/UploadPage.css` (delete their `.field`, `.field-error`, `.notice*` rules; keep page-specific ones like `.login__notice`)
- Test: `src/styles/components.test.js`

**Interfaces:**
- Consumes: Task 1 tokens.
- Produces classes (existing names restyled, new ones added): `btn`, `btn-primary` (gold gradient, `--c-cta-ink`), `btn-secondary` (glass), `btn-ghost`, `btn-danger`, `btn-sm`, `btn-icon`; `field`, `field-error`, `field-hint`, `checkbox`, `switch`; `notice`, `notice--error|success|warn|info`; `glass` (fill + blur + border + highlight), `glass--strong`, `glass-card` (hover border glow), `chip`, `chip--live|warn|muted`; `tabs`, `tabs__tab[aria-selected=true]`; `dialog` (+ `[open]` fade/scale), `dropdown`, `tooltip`; `skeleton`, `spinner`; `page-header`, `empty-state`; `table` (sticky header). Min hit area 44px for `btn` (not `btn-sm`).

- [ ] **Step 1: Write the failing test** `src/styles/components.test.js` (fs-based; reads every `src/**/*.css` with `fs.readdirSync` recursive):

```js
test('field and notice are defined only in components.css', () => {
  for (const sel of ['.field {', '.notice {', '.field-error {', '.btn {']) {
    expect(filesDefining(sel)).toEqual(['src/styles/components.css'])
  }
})
test('every backdrop-filter has a webkit twin and a no-blur fallback', () => {
  const css = read('src/styles/components.css')
  expect(count(css, /(?<!-webkit-)backdrop-filter:/g)).toBe(count(css, /-webkit-backdrop-filter:/g))
  expect(css).toMatch(/@supports not \(\(backdrop-filter: blur\(1px\)\) or \(-webkit-backdrop-filter: blur\(1px\)\)\)/)
})
test('motion is switched off under reduced motion', () => {
  expect(read('src/styles/components.css')).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*transition: none/)
})
test('components.css loads after tokens and global', () => {
  const main = read('src/main.jsx')
  expect(main.indexOf("styles/components.css")).toBeGreaterThan(main.indexOf("styles/global.css"))
})
```

- [ ] **Step 2: Run** `npx vitest run src/styles/components.test.js` — FAIL.
- [ ] **Step 3: Write `components.css`** with the classes above, tokens only (no raw hex except inside `@supports` fallback, which uses `var(--surface-glass-strong)`). Hover: `btn-primary` lifts `translateY(-1px)` + `--glow-gold`; `glass-card` border goes `rgb(212 175 55 / .35)`. Move button rules out of `global.css`; delete the three page duplicates.
- [ ] **Step 4: Run** the test — PASS; `npx vitest run` all PASS; `npm run lint` clean.
- [ ] **Step 5: Commit** `feat(design): shared glass components; btn/field/notice centralised`

### Task 3: Glass header (sliding indicator, Escape) + glass footer

**Files:**
- Modify: `src/components/layout/SiteHeader.jsx`, `SiteHeader.css`, `SiteFooter.css`
- Test: `src/components/layout/SiteHeader.test.jsx` (add tests; keep the existing one)

**Interfaces:**
- Consumes: `glass`, `btn-primary`, tokens.
- Produces: `<span className="site-header__indicator" aria-hidden="true" data-testid="nav-indicator" />` inside `nav ul`, rendered **only** when a LINK matches the current path (use `matchPath({ path: to, end }, pathname)`). Position from the active link's `offsetLeft`/`offsetWidth`, measured in `useLayoutEffect` on `[pathname]` and on window `resize`, written to CSS vars `--ind-x` / `--ind-w`; transition `transform, width` at `--dur`. Hidden below the mobile breakpoint (menu shows a left gold bar on the active link instead).

- [ ] **Step 1: Write the failing tests** (render helper `at(path)` wraps `SiteHeader` in `MemoryRouter initialEntries={[path]}`, as the existing test does):

```js
test('the gold indicator shows under the active link', () => {
  at('/about'); expect(screen.getByTestId('nav-indicator')).toBeInTheDocument()
})
test('no indicator on pages with no nav link (login, 404)', () => {
  at('/login'); expect(screen.queryByTestId('nav-indicator')).toBeNull()
})
test('Escape closes the mobile menu and returns focus to the toggle', async () => {
  const user = userEvent.setup(); at('/')
  await user.click(screen.getByRole('button', { name: 'Open menu' }))
  await user.keyboard('{Escape}')
  const toggle = screen.getByRole('button', { name: 'Open menu' })
  expect(toggle).toHaveAttribute('aria-expanded', 'false'); expect(toggle).toHaveFocus()
})
```

- [ ] **Step 2: Run** `npx vitest run src/components/layout` — the three new tests FAIL, existing PASS.
- [ ] **Step 3: Implement** indicator + a `keydown` listener (attached only while open) that closes and focuses the toggle (`useRef` on the button). CSS: header `glass` at 16px blur when solid; transparent state gets a top scrim `linear-gradient(rgb(8 13 10 / .7), transparent)` so links stay readable over the hero; mobile menu is a `glass--strong` panel that fades/slides down 8px at `--dur` (off under reduced motion). Footer: `glass` top border band, credits kept verbatim, muted text.
- [ ] **Step 4: Run** `npx vitest run src/components/layout` — all PASS.
- [ ] **Step 5: Commit** `feat(design): glass header with sliding indicator and Escape close; glass footer`

### Task 4: Home sections restyle

**Files:**
- Modify: `src/components/home/HeroSection.css`, `FeatureCards.css`, `HowItWorks.css`, `src/pages/HomePage.css` (study-area styles live here); CSS only
- Modify (class names only, if needed): `FeatureCards.jsx`, `HowItWorks.jsx`, `StudyAreaSection.jsx` — add `glass-card` to card elements
- Test: `src/styles/components.test.js` (add one test)

**Interfaces:** Consumes Task 1–2 tokens and classes. Hero markup, 3D logic, `layoutMode` breakpoint `@media (max-width:767px),(max-aspect-ratio:1249/1000)` unchanged.

- [ ] **Step 1: Write the failing test** (in `components.test.js`):

```js
test('public CSS no longer hard-codes the old gold or surfaces', () => {
  const files = cssUnder(['src/components/home', 'src/components/layout', 'src/pages'])
    .filter((f) => !f.endsWith('MapPage.css')) // map chrome is phase 2
  for (const f of files) expect(read(f)).not.toMatch(/201 162 39|#c9a227|#163f2c|#161d1a/i)
})
```

- [ ] **Step 2: Run** — FAIL (e.g. `HowItWorks.css` has `rgb(201 162 39 / 0.35)`).
- [ ] **Step 3: Restyle**: hero info panel and credits on `glass--strong`; CTAs `btn-primary` + `btn-secondary`; feature, study-area stat and how-it-works step cards are `glass-card` at `--radius-lg`; step numbers in `--accent` at 35% via `color-mix(in srgb, var(--accent) 35%, transparent)`; closing CTA band = glass with a soft gold radial, no second gradient. Stats keep their existing source and "calculated" / demo labels.
- [ ] **Step 4: Run** `npx vitest run` — all PASS (HeroSection, HomePage tests unchanged).
- [ ] **Step 5: Commit** `feat(design): home sections on glass cards`

### Task 5: About page rewrite

**Files:**
- Modify: `src/content/about.js`, `src/pages/AboutPage.jsx`, `src/pages/ContentPage.css`
- Test: `src/pages/AboutPage.test.jsx` (replace the "planned" test, whose behaviour the spec retires, with the tests below)

**Interfaces:**
- Consumes: `getBoundaries()` from `src/services/map-service.js` (already used by `StudyAreaSection`), `area` from `@turf/turf`, `DemoDataBadge`, `glass-card`.
- Produces `about` shape: `{ title, lead, overview: string[], studyArea: { text }, purpose: string[], audiences: {title,text}[], method: {title,text}[], technology: {name,role}[], imagery: { text, licence }, results: { text: 'Not yet provided. …' }, demoNote, sources: string[], acknowledgements: string[] }`.
- Section order and `h2` text: Overview, Study area, Purpose, Who it serves, How the system works, Technology, Satellite imagery, Results and accuracy, Data sources and acknowledgements.

Content rules (all copy from README, specs, `public/data/boundaries/SOURCE.md`, and `HowItWorks.jsx`):
- Overview: "thesis prototype"; mapping and visualization only, no prediction of disease, yield or harvest (keep that sentence).
- Study area: barangay count and area in km² computed live from `getBoundaries()`, shown as `{n} barangays · {x.x} km²` with the label "calculated from the official boundary data". While loading: a `skeleton` line. On error: the text without numbers.
- Audiences: portal described as working — Municipal Agriculturist uploads or draws, reviews, approves/rejects with a reason, views reports; System Administrator manages users and settings. No "(Planned portal.)".
- Method (present tense): Upload (GeoJSON, CSV, zipped Shapefile, KML/KMZ, or draw on map) → Check (inside Guindulman, correct barangay, valid date, valid polygon) → Review (approve, or reject with a reason) → Publish (only approved data on the public map).
- Technology: React + Vite (interface), Leaflet (map), Turf.js (geometry checks and measurement), Supabase — PostgreSQL/PostGIS, Auth, row-level security (data and sign-in).
- Imagery: Sentinel-2 cloudless mosaic EOxCloudless 2024 by EOX IT Services GmbH, with its CC BY-NC-SA 4.0 non-commercial licence.
- Results: "Not yet provided. Accuracy figures and findings will be added when field-verified results exist." No numbers, no `%`.

- [ ] **Step 1: Write the failing tests** (mock `getBoundaries` with `loadBoundaries()` from `src/test/fixtures.js`, as `HeroSection.test.jsx` does):

```js
test('all About sections are present in order', () => {
  renderAbout()
  expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
    'Overview', 'Study area', 'Purpose', 'Who it serves', 'How the system works',
    'Technology', 'Satellite imagery', 'Results and accuracy', 'Data sources and acknowledgements'])
})
test('the portal is described as working, not planned', () => {
  renderAbout(); expect(document.body).not.toHaveTextContent(/planned|not yet available/i)
})
test('study-area numbers are calculated from the boundary data and labelled so', async () => {
  renderAbout()
  const n = loadBoundaries().barangays.features.length
  expect(await screen.findByText(new RegExp(`${n} barangays`))).toBeInTheDocument()
  expect(screen.getByText(/calculated from the official boundary data/i)).toBeInTheDocument()
})
test('no accuracy figures: results say not yet provided', () => {
  renderAbout()
  const results = screen.getByRole('region', { name: 'Results and accuracy' })
  expect(results).toHaveTextContent(/not yet provided/i); expect(results).not.toHaveTextContent(/\d+(\.\d+)?\s?%/)
})
test('sources credit NAMRIA / PSA and EOxCloudless with licences', () => {
  renderAbout()
  expect(screen.getByText(/NAMRIA \/ PSA.*CC BY-IGO/)).toBeInTheDocument()
  expect(screen.getAllByText(/EOxCloudless/).length).toBeGreaterThan(0)
  expect(screen.getAllByText(/CC BY-NC-SA 4\.0/).length).toBeGreaterThan(0)
})
```

(Sections use `<section aria-labelledby>` so `getByRole('region', { name })` works.)

- [ ] **Step 2: Run** `npx vitest run src/pages/AboutPage.test.jsx` — FAIL.
- [ ] **Step 3: Rewrite** `about.js` (keep the top comment) and `AboutPage.jsx`: hero with eyebrow + title + lead; sections as `glass-card` blocks in a two-column grid ≥ 1024px, one column below; method as a numbered step row; technology as `chip` list; demo note with `DemoDataBadge`. `ContentPage.css` uses tokens only.
- [ ] **Step 4: Run** `npx vitest run` — all PASS.
- [ ] **Step 5: Commit** `feat(about): rewritten About page with documented facts only`

### Task 6: Login, 404, demo badge

**Files:**
- Modify: `src/pages/LoginPage.css`, `src/pages/NotFoundPage.jsx`, `src/components/DemoDataBadge.css`
- Create: `src/pages/NotFoundPage.css`, `src/pages/NotFoundPage.test.jsx`

**Interfaces:** Consumes `glass--strong`, `btn-*`, `field`, `notice`, `--c-apricot`. `DemoDataBadge.jsx` markup unchanged.

- [ ] **Step 1: Write the failing test** `NotFoundPage.test.jsx`:

```js
test('404 has a heading, a home link and a map link', () => {
  render(<MemoryRouter><NotFoundPage /></MemoryRouter>)
  expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/')
  expect(screen.getByRole('link', { name: 'Open the map' })).toHaveAttribute('href', '/map')
})
```

- [ ] **Step 2: Run** — FAIL (no map link).
- [ ] **Step 3: Implement**: 404 → centered `glass--strong` card, class `not-found`, inline style removed, buttons `btn-primary` (home) + `btn-secondary` (map). Login → centered `glass--strong` card at `--radius-xl` on the ambient bg. Badge → `color: var(--c-apricot)`, `border: 1px dashed`, apricot 12% fill; banner variant on `--surface-glass-strong`.
- [ ] **Step 4: Run** `npx vitest run` — all PASS (LoginPage and DemoDataBadge tests unchanged).
- [ ] **Step 5: Commit** `feat(design): glass login and 404; apricot dashed demo badge`

### Task 7: Verification

- [ ] **Step 1:** `npx vitest run` — all PASS (count ≥ 296 + new). `npm run lint` — 0 errors. `npm run build` — succeeds.
- [ ] **Step 2: Browser** (dev server `vite-dev`, port 5174) at 1920×1080, 1280×800, 1024×700, 820×1180, 375×812, and 375×667 for `/`: Home, About, Login, 404. Per size: no horizontal scroll (`document.documentElement.scrollWidth <= innerWidth`), header readable before and after scroll, indicator under the active link and moving on navigation, mobile menu opens/Escape closes, no console errors.
- [ ] **Step 3: Reduced motion** emulation: indicator jumps without sliding, no hover lift, reveals static.
- [ ] **Step 4: Smoke** `/map` and `/portal` (signed in by the student): new colours, text readable, nothing broken; note issues for phases 2–3, fix only regressions.
- [ ] **Step 5:** Fresh final reviewer on the branch diff, one fix pass, then offer the merge.

### Task 4b: Hero map product shot (replaces the 3D hero)

**Spec:** `docs/superpowers/specs/2026-11-27-hero-map-shot-design.md` (amends Task 4's "3D logic unchanged").

**Files:**
- Create: `src/components/home/heroMap.js` (+ `heroMap.test.js`), `src/components/home/HeroMap.jsx`
- Rewrite: `src/components/home/HeroSection.jsx`, `HeroSection.css`, `HeroSection.test.jsx`
- Modify: `src/pages/HomePage.test.jsx` (hero assertion → map card)
- Delete: `src/components/home/hero3d/` (all files and tests); `three` from `package.json` (`npm uninstall three`)

**Interfaces:**
- `makeMercator(bounds: [w,s,e,n], width: number, height: number) → (lng, lat) => [x, y]` — Web Mercator, (w,n)→(0,0), (e,s)→(width,height).
- `featurePath(feature, project) → string` — SVG `d` of every ring of a Polygon/MultiPolygon, each `M…Z`.
- `<HeroMap boundaries plantations />` — `figure.hero-map.glass--strong`; SVG `role="img"` named "Map of Guindulman: barangay boundaries and banana plantation areas on satellite imagery"; `data-testid="barangay"` per barangay path, `data-testid="plantation"` per plantation path with `fill` = `varietyColor(variety)`.

- [ ] **Step 1: Failing tests.** `heroMap.test.js`: the image corners map to (0,0) and (width,height); a point at the bounds' centre longitude maps to width/2; `featurePath` of a 2-polygon MultiPolygon has two `M` and two `Z`. `HeroSection.test.jsx` (boundaries and plantations mocked as today): title, eyebrow and both CTAs; credits name NAMRIA / PSA and EOxCloudless; map card has one barangay path per fixture barangay and one plantation path per fixture plantation, each filled with its variety colour; figures show `{n} barangays`, the area in km² and "calculated from boundary data"; the legend names each variety present; hovering a barangay shows its name in the card; demo badge present for demo data and absent for real data; plantations failing → barangays still drawn, no plantation paths; boundaries failing → plain satellite `img` named /Satellite view of Guindulman/; no rotation button.
- [ ] **Step 2: Run** `npx vitest run src/components/home` — new tests FAIL.
- [ ] **Step 3: Implement** per the spec; delete `hero3d/`; `npm uninstall three`.
- [ ] **Step 4: Run** `npx vitest run src/components/home src/pages/HomePage.test.jsx src/styles` — PASS; lint clean.
- [ ] **Step 5: Commit** `feat(home): map product-shot hero replaces the 3D model`
