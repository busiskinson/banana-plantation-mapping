# Premium redesign — Phase 2 (map page) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the map page's chrome (search, layers, GIS tools, legend, zoom, scale, popups, info panel, loading) as glass panels on the phase-1 design system, with hover feedback on barangays, without touching map data, interactions or coordinates.

**Architecture:** CSS-first. `src/pages/MapPage.css` is rewritten on tokens with one map-panel surface. JS changes are small and isolated: the `COLORS` constants in `mapStyle.js` (spec'd gold/line values), a hover variant of `barangayStyle` bound in `MapView.jsx`, Escape-to-close on `InfoPanel`, and a skeleton in `MapLoading`.

**Tech Stack:** React 19, Leaflet 1.9.4 + Geoman, plain CSS, Vitest + Testing Library (jsdom, `css: false`).

**Spec:** `docs/superpowers/specs/2026-11-27-premium-redesign-design.md` (§4 Phase 2, "Settled after the builder check")

## Global Constraints

- Leaflet, data, layers, interactions, coordinates, routes, the variety colours (`varieties.js`) and the credits line stay as they are.
- JS colours: `COLORS.gold` `#C9A227` → `#D4AF37`, `COLORS.line` `#F2F1EC` → `#F5F5F5`, `COLORS.background` → `#080D0A`; the measure line and end points in `MapView.jsx` use `COLORS` instead of literals. Affected tests updated to the new values.
- Panels over the live map: 10px blur (`var(--blur-map)`), never `--blur-chrome`; `-webkit-` twin and `@supports` fallback for every `backdrop-filter`.
- **Ruling (contrast over imagery):** the spec's strong fill `rgb(16 37 26 / 0.78)` composited over bright imagery gives muted text only ~3.5:1. Map panels use a new token `--surface-map: rgb(8 18 13 / 0.86)`, which keeps muted text ≥ 4.5:1 even over white. The spec's own anti-goal (contrast ≥ 4.5:1 over the satellite map) wins over the 0.78 figure.
- Touch targets ≥ 44px on phones; no horizontal scroll at 1920×1080, 1280×800, 1024×700, 820×1180, 375×812, 375×667.
- Under `prefers-reduced-motion: reduce`, no transitions or animations move.
- No new dependencies. Tokens only in CSS (raw hex only for Leaflet-required values inside `mapStyle.js`).
- Work on branch `redesign-phase2`. Merge only on the student's OK.

## Review Focus

1. **Bright imagery under panels** (sand, clouds, concrete): muted text in panels must stay ≥ 4.5:1. Pinned by the Task 1 token test (composited over white).
2. **Hovering the selected barangay, then leaving it**: it must return to its selected style, not the plain one. Pinned in Task 1.
3. **Phone with the info sheet open**: the sheet must not cover the zoom buttons or credits so badly they are unreachable, and it must close with its button and with Escape. Escape pinned in Task 3; layout checked in Task 4.
4. **Imagery offline** (dark fallback background): panels and the offline chip stay readable. Checked in Task 4.
5. **Measure mode on a phone**: the measure chip and its exit button stay reachable above the bottom controls. Checked in Task 4.

---

### Task 1: Map colours, map-panel token, barangay hover

**Files:**
- Modify: `src/components/map/mapStyle.js`, `src/components/map/MapView.jsx`, `src/styles/tokens.css`
- Test: `src/components/map/mapStyle.test.js`, `src/components/map/MapView.test.jsx`, `src/styles/tokens.test.js`

**Interfaces:**
- Produces: `COLORS = { background: '#080D0A', gold: '#D4AF37', line: '#F5F5F5', plantation: '#7FA650' }`; `barangayStyle(selected: boolean, hovered = false)` — hovered: `opacity: 0.95`, `color: '#F5D76E'`, `fillOpacity: selected ? 0.16 : 0.07`; not hovered: unchanged values. CSS token `--surface-map: rgb(8 18 13 / 0.86)`.

- [ ] **Step 1: Failing tests.**
  - `mapStyle.test.js`: change the expected outline colour to `'#D4AF37'`; add `expect(COLORS.line).toBe('#F5F5F5')`; add `test('a hovered barangay brightens, and keeps its selected fill', …)` asserting `barangayStyle(false, true)` → `{ color: '#F5D76E', fillOpacity: 0.07 }` and `barangayStyle(true, true).fillOpacity` → `0.16`.
  - `MapView.test.jsx`: `test('hovering a barangay highlights it and leaving restores it', …)` — render, take the first `path.leaflet-interactive` on the barangays pane (`.leaflet-barangays-pane path`), `fireEvent.mouseOver` → `stroke` attribute `#F5D76E`; `fireEvent.mouseOut` → `stroke` `#F5F5F5`.
  - `tokens.test.js`: `raw('--surface-map')` is `rgb(8 18 13 / 0.86)`; `test.each` row `['muted on map panel over white', '#a7b2a9', over([8, 18, 13, 0.86], '#ffffff')]` ≥ 4.5 and the same for `#f5f5f5`.
- [ ] **Step 2: Run** `npx vitest run src/components/map/mapStyle.test.js src/components/map/MapView.test.jsx src/styles/tokens.test.js` — the new assertions FAIL.
- [ ] **Step 3: Implement.** New `COLORS`; hover variant; in `MapView.jsx` barangay `onEachFeature` add `mouseover` / `mouseout` that call `layer.setStyle(barangayStyle(isSelected, hovered))`, where `isSelected` reads the current selection from a ref (Leaflet handlers bind once); measure marker/line use `COLORS.line` / `COLORS.gold`. Add `--surface-map` to `tokens.css`.
- [ ] **Step 4: Run** the same command — PASS; `npx vitest run src/components/map` — PASS.
- [ ] **Step 5: Commit** `feat(map): spec gold/line colours, map-panel surface, barangay hover`

### Task 2: Glass map chrome (MapPage.css rewrite)

**Files:**
- Modify: `src/pages/MapPage.css` (rewrite on tokens), `src/components/DemoDataBadge.css` only if the banner needs `--surface-map`
- Test: `src/styles/components.test.js` (add tests)

**Interfaces:** Consumes `--surface-map`, `--blur-map`, `--glass-border`, `--glass-highlight`, `--radius*`, `--shadow-*`, `chip`, `btn-*`. Class names in JSX stay the same (no markup change), so existing map tests are unaffected.

Look per element (all panels: `--surface-map` fill, 10px blur, `--glass-border`, top hairline, `--radius-lg`, `--shadow-2`):
- `.map-card`, search field + results, layer panel (desktop card and phone sheet), GIS tools card, legend, measure chip, offline chip, `.map-page__banner`.
- Leaflet `.leaflet-bar` zoom buttons: 44px glass squares, gold-light icon on hover; `.leaflet-control-scale-line`: glass pill, mono text.
- Popups `.map-popup-wrap .leaflet-popup-content-wrapper` + tip: glass, `--radius`, mono coordinates.
- `.info-panel--side`: glass column at the right, `--radius-xl`; `.info-panel--sheet`: glass bottom sheet with top radius `--radius-xl`, a 36×4 grabber bar (CSS `::before`), `max-height: 55svh`, scrolls inside.
- Focus: lime ring on every control; selected layer rows and search option use a gold left bar.
- Credits: small muted text on a `--surface-map` strip.

- [ ] **Step 1: Failing tests** (in `components.test.js`):

```js
test('map chrome uses the map panel surface and the map blur only', () => {
  const css = read('src/pages/MapPage.css')
  expect(css).toMatch(/var\(--surface-map\)/)
  expect(css).not.toMatch(/--blur-chrome/)
  expect(count(css, /(?<!-webkit-)backdrop-filter:/g)).toBe(count(css, /-webkit-backdrop-filter:/g))
  expect(css).toMatch(/@supports not \(\(backdrop-filter: blur\(1px\)\) or \(-webkit-backdrop-filter: blur\(1px\)\)\)/)
})
test('map CSS no longer hard-codes the old palette', () => {
  expect(read('src/pages/MapPage.css')).not.toMatch(/201 162 39|#c9a227|14 19 17|242 241 236|#0e1311|22 29 26/i)
})
test('map controls switch motion off under reduced motion', () => {
  expect(read('src/pages/MapPage.css')).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*transition: none/)
})
```

- [ ] **Step 2: Run** `npx vitest run src/styles/components.test.js` — the three FAIL.
- [ ] **Step 3: Rewrite `MapPage.css`** keeping every existing selector's layout role (positions, breakpoints at 767px/900px as today) and replacing surfaces, borders, radii, shadows and colours with tokens per the list above.
- [ ] **Step 4: Run** `npx vitest run src/styles src/pages src/components/map` — PASS.
- [ ] **Step 5: Commit** `feat(map): glass map chrome`

### Task 3: Info panel Escape + loading skeleton

**Files:**
- Modify: `src/components/map/InfoPanel.jsx`, `src/components/map/MapLoading.jsx`
- Test: `src/components/map/InfoPanel.test.jsx`, create `src/components/map/MapLoading.test.jsx`

**Interfaces:**
- `InfoPanel` closes on Escape (document `keydown`, listener only while a selection is shown) by calling `onClose`.
- `MapLoading({ error })`: loading → `role="status"`, a glass card with `.spinner` and the text "Loading map data…", plus `aria-hidden` skeleton placeholders where the side panels sit (`.map-loading__skeleton`, three `.skeleton` blocks); error → `role="alert"` with `notice notice--error`, no skeletons.

- [ ] **Step 1: Failing tests.** `InfoPanel.test.jsx`: `test('Escape closes the details panel', …)` — render with a barangay selection and `onClose = vi.fn()`, `await user.keyboard('{Escape}')`, `expect(onClose).toHaveBeenCalledTimes(1)`. `MapLoading.test.jsx`: loading shows `role=status` with "Loading map data…" and 3 elements with class `skeleton`; error shows `role=alert` with the message and class `notice--error`, and no `skeleton`.
- [ ] **Step 2: Run** `npx vitest run src/components/map/InfoPanel.test.jsx src/components/map/MapLoading.test.jsx` — FAIL.
- [ ] **Step 3: Implement** both; style `.map-loading__skeleton` in `MapPage.css` (left column blocks matching search, layers and legend sizes; hidden below 768px except one bar).
- [ ] **Step 4: Run** `npx vitest run src/components/map src/pages` — PASS.
- [ ] **Step 5: Commit** `feat(map): Escape closes details; skeleton while the map loads`

### Task 4: Verification

- [ ] **Step 1:** `npx vitest run` — all PASS; `npm run lint` — clean; `npm run build` — succeeds.
- [ ] **Step 2: Browser** `/map` at the six sizes: no horizontal scroll; panels readable over bright and dark imagery (measure computed colours with `javascript_tool`); hover a barangay; select a plantation and a barangay (side panel / bottom sheet), close with button and Escape; measure mode on 375×667 (chip + exit reachable); popups; zoom buttons and scale bar.
- [ ] **Step 3: Offline look:** block the tile host (or toggle Satellite off) and check panel and offline-chip readability.
- [ ] **Step 4:** Fresh final reviewer on the branch diff with this Review Focus; one fix pass; offer the merge.
