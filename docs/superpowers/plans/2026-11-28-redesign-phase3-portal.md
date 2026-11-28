# Premium redesign — Phase 3 (portal) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the staff portal (shell, 10 pages, dialogs, tables, forms, charts) on the phase-1 design system, add loading skeletons and an accessible phone drawer, and retire the old token aliases.

**Architecture:** Shared portal pieces (data tables, dialogs, status badges, loading block) move into `src/styles/components.css` or one small shared component, so pages keep only layout CSS. The shell gets a glass top bar and sidebar with a gold active bar and a phone drawer with backdrop and Escape. Last, every use of the old alias names is replaced and the aliases are deleted from `tokens.css`.

**Tech Stack:** React 19, react-router 7, plain CSS, Leaflet (portal draw and preview maps), Vitest + Testing Library (jsdom, `css: false`).

**Spec:** `docs/superpowers/specs/2026-11-27-premium-redesign-design.md` (§5 Phase 3, Design decisions "Layers", "Settled after the builder check")

## Global Constraints

- Portal behaviour, routes, Supabase calls, roles, validation and tests' behaviour stay the same; tests are updated only where markup changes, never deleted.
- JS map colours: `DrawMap.jsx` and `PreviewMap.jsx` use `COLORS.line` instead of `'#f2f1ec'`; the error red `#e5654f` stays.
- Charts recoloured to the palette (gold bars, lime for approved), numbers in JetBrains Mono.
- Dialogs: glass, animated open (backdrop fade + dialog rise/scale at `--dur`); off under reduced motion.
- Text contrast ≥ 4.5:1; touch targets ≥ 44px; no horizontal page scroll at 1920×1080, 1280×800, 1024×700, 820×1180, 375×812 (wide tables scroll inside their own wrapper).
- Old aliases retired at the end: `--bg`, `--surface`, `--surface-2`, `--border`, `--primary`, `--primary-hover`, `--earth`, `--gold`, `--shadow` removed from `tokens.css` and from every CSS/JS file. `--text`, `--text-muted`, `--danger`, `--demo`, `--plantation` stay (semantic names).
- No new dependencies. Tokens only in CSS.
- **Ruling (dialog close animation):** dialogs animate on open only. Their parents mount them conditionally (`{x && <Dialog/>}`), so a close animation needs a delayed-unmount wrapper in every parent; the open animation gives the polish at a fraction of the change. Close stays instant.
- Work on branch `redesign-phase3`. Browser checks of the portal need the student to sign in in the pane (Claude never types passwords). Merge only on the student's OK.

## Review Focus

1. **Wide tables on a phone** (Records, Reports, Verification): the table scrolls inside its wrapper; the page itself never scrolls sideways; the sticky header stays aligned. Checked in Task 6.
2. **A dialog taller than a short phone screen** (Create user at 375×667): its action buttons stay reachable. Pinned by the existing sticky-actions rule, kept in Task 2; checked in Task 6.
3. **Drawer left open, then the window widened to desktop**: no stuck backdrop or locked page. Pinned in Task 1 (backdrop only renders while open; CSS hides it ≥ 1024px).
4. **Empty and failed states** (no submissions, load error): readable, not a blank glass box. Pinned in Task 4 (loading block test) and checked in Task 6.
5. **Agriculturist vs admin**: the Admin nav section only for admins, and the active bar correct on admin pages. Existing `PortalLayout.test.jsx` keeps covering it.

---

### Task 1: Portal shell (glass top bar, sidebar, phone drawer)

**Files:**
- Modify: `src/portal/PortalLayout.jsx`, `src/portal/PortalLayout.css`
- Test: `src/portal/PortalLayout.test.jsx`

**Interfaces:**
- Produces: a `<div className="portal__backdrop" data-testid="portal-backdrop" />` rendered only while the drawer is open (click closes it); Escape closes the drawer and focuses the menu button (`useRef`), document listener only while open.

- [ ] **Step 1: Failing tests** in `PortalLayout.test.jsx` (reuse its existing render helper):
  - `test('Escape closes the navigation drawer and returns focus to the menu button', …)` — click "Open navigation", press Escape → button named "Open navigation", `aria-expanded="false"`, has focus.
  - `test('clicking the backdrop closes the navigation drawer', …)` — open, click `getByTestId('portal-backdrop')` → `aria-expanded="false"`, backdrop gone.
- [ ] **Step 2: Run** `npx vitest run src/portal/PortalLayout.test.jsx` — the two FAIL.
- [ ] **Step 3: Implement.** CSS: top bar `--surface-glass-strong` + 16px blur (with `@supports` fallback); sidebar glass column; links: hover `rgb(245 245 245 / .05)`, active gold left bar + `rgb(212 175 55 / .1)` fill; role text `--accent`; phone drawer slides in (`transform` at `--dur`, off under reduced motion); `.portal__backdrop` `rgb(4 8 6 / .6)`, hidden ≥ 1024px.
- [ ] **Step 4: Run** `npx vitest run src/portal/PortalLayout.test.jsx` — PASS.
- [ ] **Step 5: Commit** `feat(portal): glass shell with phone drawer, backdrop and Escape`

### Task 2: Shared portal primitives (tables, dialogs, badges, fields)

**Files:**
- Modify: `src/styles/components.css`, `src/portal/components/ValidationTable.css` (keep only `.validation-table` rules), `src/portal/components/RejectDialog.css` (delete; remove its import from `RejectDialog.jsx`, and import nothing — styles now global), `src/portal/components/StatusBadge.css`, `src/portal/pages/ReportsPage.css`
- Test: `src/styles/components.test.js`

**Interfaces:**
- `components.css` becomes the only home of `.table-wrap`, `.data-table`, `.dialog-backdrop`, `.dialog`, `.dialog__text`, `.dialog__actions`, `.btn-danger`. The phase-1 `<dialog>`-oriented `.dialog` rules are merged into these (portal markup uses `div.dialog-backdrop > .dialog`).
- `.table-wrap`: glass, `max-height: 70vh; overflow: auto` (sticky header works inside it); `.data-table th` sticky with `--c-forest` fill; row hover.
- `.dialog-backdrop` fades in, `.dialog` rises 8px + scales from 0.98 (`--dur`); `.dialog__actions` keeps its sticky bottom with `--surface-map` fill.
- Shared `.empty-state` primitive removed (only `ReportsPage` uses the class, with its own rules); `.field select` gets an opaque `--c-forest` background and `:root { color-scheme: dark; }` so native dropdowns render dark.
- `StatusBadge`: approved lime, pending gold, rejected `#f08c79`, draft/archived muted, mock apricot dashed.

- [ ] **Step 1: Failing tests** in `components.test.js`:

```js
test('portal tables, dialogs and the danger button are defined once, in components.css', () => {
  for (const sel of ['.table-wrap {', '.data-table {', '.dialog-backdrop {', '.dialog {', '.dialog__actions {', '.btn-danger {']) {
    expect(filesDefining(sel), sel).toEqual(['src/styles/components.css'])
  }
})
test('native selects render dark and opaque', () => {
  const css = read('src/styles/components.css')
  expect(css).toMatch(/:root\s*\{[^}]*color-scheme:\s*dark/)
  expect(css).toMatch(/\.field select\s*\{[^}]*background:\s*var\(--c-forest\)/)
  expect(css).not.toMatch(/^\.empty-state\b/m)
})
test('dialogs animate open and stay still under reduced motion', () => {
  const css = read('src/styles/components.css')
  expect(css).toMatch(/\.dialog\s*\{[^}]*animation:/)
  expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*\.dialog[\s\S]*animation: none/)
})
```

- [ ] **Step 2: Run** `npx vitest run src/styles/components.test.js` — the three FAIL.
- [ ] **Step 3: Implement** the moves and styles above.
- [ ] **Step 4: Run** `npx vitest run src/styles src/portal` — PASS (dialog tests unchanged).
- [ ] **Step 5: Commit** `feat(portal): shared glass tables, dialogs and status badges`

### Task 3: Portal pages restyle

**Files:**
- Modify: `src/portal/pages/OverviewPage.css`, `UploadPage.css`, `VerificationPage.css`, `SubmissionsPage.css`, `ReportsPage.css`, `ActivityPage.css`, `AccountPage.css`, `admin/UsersPage.css`, `admin/SettingsPage.css`, `src/portal/components/DrawPanel.css`, `DrawMap.css`, `PreviewMap.css`, `BarChart.css`; `DrawMap.jsx`, `PreviewMap.jsx` (`COLORS.line`)
- Test: `src/styles/components.test.js`; `DrawMap.test.jsx` / `PreviewMap.test.jsx` only if they assert `#f2f1ec`

Look per page (cards = `glass-card`-like rules in page CSS using tokens):
- **Overview:** KPI cards glass, value in mono `--accent`, label muted, link gold-light; empty panel glass with dashed border.
- **Upload:** tabs styled like `.tabs` (gold underline on the selected tab), dropzone glass with dashed `rgb(212 175 55 / .35)` border that turns solid gold on drag-over, file chip; Draw panel glass.
- **Verification / Submissions / Records:** dataset cards glass, meta in mono, actions right-aligned.
- **Reports:** chart card glass; bars `--accent`, value labels mono muted; tables per Task 2.
- **Activity:** timeline — a 2px `--glass-border` line with a gold dot per entry, time in mono muted.
- **Account / Users / Settings:** form cards glass; Settings switch keeps its own `.switch` (portal) restyled lime-on.

- [ ] **Step 1: Failing test** in `components.test.js`:

```js
test('portal CSS no longer hard-codes the old palette', () => {
  for (const f of cssUnder(['src/portal'])) {
    expect(read(f), f).not.toMatch(/#7fc49b|#0e1311|31 92 63|242 241 236|201 162 39|#1a1407|#1a0b07|#ef7a66/i)
  }
})
```

and, in `src/portal/components/DrawMap.test.jsx` / `PreviewMap.test.jsx`, assert the plain line colour is `COLORS.line` (`'#F5F5F5'`) where an unselected, valid feature is drawn.
- [ ] **Step 2: Run** `npx vitest run src/styles/components.test.js src/portal/components` — FAIL.
- [ ] **Step 3: Restyle** per the list; JS colour swap.
- [ ] **Step 4: Run** `npx vitest run src/styles src/portal` — PASS.
- [ ] **Step 5: Commit** `feat(portal): glass pages, palette charts and activity timeline`

### Task 4: Loading block

**Files:**
- Create: `src/components/LoadingBlock.jsx`, `src/components/LoadingBlock.test.jsx`
- Modify: `ActivityPage.jsx`, `admin/SettingsPage.jsx`, `OverviewPage.jsx`, `ReportsPage.jsx`, `SubmissionsPage.jsx` (replace `<p className="muted">Loading…</p>`)

**Interfaces:**
- `LoadingBlock({ rows = 3, variant = 'lines' | 'cards' })` → `<div role="status" className="loading-block loading-block--{variant}">` with a visually-hidden "Loading…" and `rows` `aria-hidden` `.skeleton` elements (cards variant: a grid of card-shaped skeletons, used on Overview).

- [ ] **Step 1: Failing test** `LoadingBlock.test.jsx`: `render(<LoadingBlock rows={4} />)` → `getByRole('status')` has text "Loading…"; 4 `.skeleton`; `variant="cards"` adds class `loading-block--cards`.
- [ ] **Step 2: Run** `npx vitest run src/components/LoadingBlock.test.jsx` — FAIL.
- [ ] **Step 3: Implement**, style in `components.css`, swap the five pages (their tests that look for "Loading…" keep passing through the hidden text).
- [ ] **Step 4: Run** `npx vitest run src/components src/portal` — PASS.
- [ ] **Step 5: Commit** `feat(portal): skeleton loading blocks`

### Task 5: Retire the old token aliases

**Files:**
- Modify: `src/styles/tokens.css`, `src/styles/tokens.test.js`, every CSS file still using the aliases (`grep -rlE "var\(--(bg|surface|surface-2|border|primary|primary-hover|earth|gold|shadow)\)" src`)

Mapping: `--bg` → `--c-bg`; `--surface` → `--c-green-2`; `--surface-2` → `rgb(245 245 245 / 0.05)` hover fill; `--border` → `--glass-border`; `--gold` → `--accent`; `--primary-hover` / `--primary` → `--accent` (bars) or `--c-green-2` (fills); `--shadow` → `--shadow-2`; `--earth` unused.

- [ ] **Step 1: Failing test** — in `tokens.test.js` replace `test('old names alias the new palette', …)` (the spec retires the aliases in this phase) with:

```js
test('old alias names are retired everywhere', () => {
  for (const n of ['--bg', '--surface', '--surface-2', '--border', '--primary', '--primary-hover', '--earth', '--gold', '--shadow']) {
    expect(raw(n), n).toBeUndefined()
  }
  // and no CSS or JS file uses them
  expect(usesOf(/var\(--(bg|surface|surface-2|border|primary|primary-hover|earth|gold|shadow)\)/)).toEqual([])
})
```

(`usesOf(re)` walks `src` for `.css/.js/.jsx` files and returns the paths whose text matches; it lives in the test file.)
- [ ] **Step 2: Run** `npx vitest run src/styles/tokens.test.js` — FAIL.
- [ ] **Step 3: Replace** every use per the mapping; delete the aliases.
- [ ] **Step 4: Run** `npx vitest run` — all PASS.
- [ ] **Step 5: Commit** `refactor(design): retire old token aliases`

### Task 6: Verification

- [ ] **Step 1:** `npx vitest run` — all PASS; `npm run lint` — clean; `npm run build` — succeeds.
- [ ] **Step 2: Public smoke:** `/`, `/map`, `/about`, `/login`, 404 at 1280×800 and 375×812 — unchanged look (alias removal must not shift colours).
- [ ] **Step 3: Portal (student signs in):** all 10 pages at the five sizes — no page-level horizontal scroll, tables scroll in their wrapper with a sticky header, drawer + backdrop + Escape on phones, each dialog opens animated and its buttons stay reachable at 375×667, Upload drop zone and Draw tab, Reports chart, Activity timeline, Settings switch.
- [ ] **Step 4:** Fresh final reviewer with this Review Focus; one fix pass; offer the merge.
