# Premium AgriTech GIS redesign (whole site + portal) — design

**Status:** builder-checked, awaiting approval · **Size:** project, built in 3 phases (3 plans, 3 branches, 3 merges)

## Intent and why
Make the whole Banana Plantation Mapping site look and feel like a **premium commercial AgriTech GIS
product**, fit to present to the Municipal Agriculturist, agricultural organisations and academic
evaluators. The direction is **premium dark glassmorphism with modern AgriTech GIS**, in the student's
palette (forest green, lime, gold). It improves layout, hierarchy, components, interactions and
responsiveness, not just colours. Every GIS function, piece of data and credit stays exactly as it
is. Design guidance comes from the student's **UI/UX Pro Max** plugin. The work is kept focused and
lean under the **Caveman** workflow.

## Goals
1. One **design system** in `src/styles/tokens.css`, built from the student's palette:
   - **Base colours:** bg `#080D0A`, forest `#06140D`, secondary green `#10251A`, lime `#B7E532`,
     gold `#D4AF37`, light gold `#F5D76E`, text `#F5F5F5`, muted text `#A7B2A9`.
   - **Glass tokens:** fill `rgb(16 37 26 / 0.55)`, strong fill `/ 0.78`, blur 16 px (chrome) or 10 px
     (over the live map), border `rgb(245 245 245 / 0.08)`, hairline highlight on top
     `rgb(255 255 255 / 0.06)`.
   - **Glows:** gold `0 0 0 1px rgb(212 175 55 / .35), 0 8px 32px rgb(212 175 55 / .12)`; lime for
     "live" and success states.
   - **Radii:** 8 / 12 / 16 / 24 px and pill. **Shadows:** 3 elevations.
   - **Motion:** 150 / 250 / 400 ms with `cubic-bezier(.22,1,.36,1)`. Under reduced motion, all of it
     is off.
   - **Gradients:** gold CTA `linear-gradient(135deg, #F5D76E, #D4AF37)` with dark text; an ambient
     background of soft radial forest and gold light.
2. **Shared components** (`src/styles/components.css`, used everywhere): glass card and panel,
   buttons (gold primary, glass secondary, ghost, danger, icon, sizes), field, input, select,
   textarea, checkbox, switch, badges and status chips, notices and toasts, tables, tabs, dialog
   (animated), dropdown, tooltip, skeleton loaders, spinner, focus ring, page header, empty state.
   Existing class names (`btn`, `btn-primary`, `btn-ghost`, `field`, `notice--*`, …) keep working and
   are restyled, so pages need little markup change.
3. **Phase 1 — foundation + public site:**
   - **Header:** a glass header with a sliding gold active indicator and a glass mobile menu with an
     animated open.
   - **Footer:** a glass footer.
   - **Home:** the existing 3D Guindulman hero kept and restyled (glass info panels, gold CTAs,
     credits), plus the feature, study-area and how-it-works sections as glass cards.
   - **About:** a rewritten **About** page (overview, study area, purpose, GIS technology and method,
     Sentinel-2/EOxCloudless imagery, data sources and acknowledgements) using only facts the
     project already documents. Outdated "planned portal" wording is fixed.
   - **Login:** a glass card on the ambient background.
   - **404:** styled to match.
4. **Phase 2 — map page (Leaflet stays):**
   - **Map chrome:** glass map panels (search, layers, GIS tools, legend) and glass zoom controls and
     scale bar.
   - **Popups and info panel:** glass popups, and a glass barangay/plantation info panel, as a side
     panel on desktop and a bottom sheet on phones.
   - **Feedback:** a loading skeleton and spinner, and hover/selected feedback on layers.
   - **Unchanged:** the variety colours, data, interactions and coordinates.
5. **Phase 3 — portal (10 pages + dialogs):**
   - **Shell:** a glass sidebar (active indicator, collapsible on phones) and top bar.
   - **Overview:** KPI glass cards.
   - **Data screens:** glass tables with sticky headers, the forms, the upload dropzone and draw tool,
     verification and review, reports (charts recoloured to the palette), activity timeline, account,
     users, settings, and all dialogs (reject, edit, create user) with smooth open and close.
6. **Responsive:** checked at 1920×1080, 1280×800, 1024×700, 820×1180 and 375×812 (plus 375×667 for
   the home and map pages). On phones the map stays usable: panels become sheets, touch targets are at
   least 44 px, and there is no horizontal scroll.
7. **Interactions:** button hover (lift and glow), glass-card hover (border glow), nav indicator
   slide, dropdown and dialog fade/scale, staggered card reveals, smooth in-page scrolling, and
   skeletons while data loads. All are lightweight and disabled under reduced motion.

## Non-goals
- Changing the stack (it stays **React + Vite**, despite the brief's mention of vanilla JS), the map
  library (**Leaflet**), routing, data, Supabase or the database.
- New features or new data, and any statistics or results that don't exist.
- A light theme.

## Anti-goals
- Breaking any existing function, test or credit.
- Generic "AI dashboard" looks: excessive neon, gradients everywhere, clutter, gratuitous animation.
- Text contrast below 4.5:1 anywhere, including text over glass or over the satellite map.
- A laggy map: no heavy blur stacks over the moving map.
- Presenting demo data as real (the demo badges stay).

## Constraints
- **No new runtime dependencies.** Use plain CSS and the existing `lucide-react` icons. GSAP is
  already a dependency and may be used for the staggered reveals already done by
  `useScrollReveal`.
- **Fonts:** keep the bundled offline fonts: Playfair Display (display headings), Inter (UI and body),
  JetBrains Mono (numbers, coordinates, codes).
- **Blur:** `backdrop-filter` with `-webkit-` and an `@supports` fallback to the solid strong fill.
- **Existing tests:** they must keep passing. Where markup changes, the tests are updated to the same
  behaviour, never deleted to make a change pass.
- **Each phase:** its own branch, the full suite plus lint plus build, browser checks at the sizes
  above, a fresh final reviewer, then a merge only with the student's OK.

## Approaches (picked: A)
- **A — design-system-first, 3 phases** (picked): tokens and components first, then public, map,
  portal. Each phase is reviewable and mergeable on its own, and the risk is contained.
- B — one big branch: a single review, but a long-lived and risky branch.
- C — add Tailwind or shadcn: a second styling system and new dependencies; dropped.

## Design decisions (builder's starting point)
- **Layers:** `tokens.css` (raw palette → semantic tokens such as `--surface-glass`, `--text`,
  `--accent`, `--accent-2`, `--success`) → `components.css` (primitives) → page and component CSS
  (layout only, using the tokens). Old token names stay as aliases during the migration, so nothing
  breaks between phases. They're removed in phase 3.
- **Ambient background:** fixed, CSS-only radial gradients (no images), behind all pages.
- **Gold CTA:** text colour `#1A1405` on the gold gradient (contrast checked). The lime accent is used
  sparingly: active and live states, success, focus.
- **Colour pairing:** the plantation variety colours (map) keep their meaning. Only the chrome changes.

## Settled after the builder check (my calls)
- **Old token names in phase 1:** old token names (`--gold`, `--surface`, `--border`, `--bg`, …)
  **alias the new palette from phase 1**, so the whole site takes the new colours at once and never
  looks mixed. Phases 2 and 3 then redo layout and components. Phase 1's browser checks therefore
  include a **smoke check of the map and portal** (contrast, nothing broken).
- **Colours set in JS:**
  - **Map (phase 2):** `mapStyle.js` gold `#C9A227` → `#D4AF37` and line `#F2F1EC` → `#F5F5F5`, and
    the same in `MapView.jsx`.
  - **Portal (phase 3):** `DrawMap.jsx` and `PreviewMap.jsx`; the error red `#e5654f` stays.
  - **Unchanged:** the variety colours.
  - **Tests:** the affected tests are updated to the new values in the same phase.
- **About sources:** only the README, the specs in `docs/superpowers/specs/`, the boundary
  `SOURCE.md` and the live study-area numbers (computed from the boundary data and labelled
  *calculated*). The portal is described as **working** (sign-in, upload or draw, review, reports;
  Supabase).
  - **Overview:** "thesis prototype".
  - **Method:** the validation rules, the PostGIS/Leaflet/Turf stack, and the Sentinel-2
    EOxCloudless 2024 imagery with its licence.
  - **No accuracy figures or findings.** They show "not yet provided" until real results exist.
- **Demo badge:** it gets its own colour, distinct from gold: a **dashed-outline muted apricot
  `#E9A86B`** badge, always with the flask icon and the "Demonstration data" text (never colour
  alone).
- **Panels over the satellite map:** they always use the **strong glass fill (0.78)** with 10 px
  blur. Text contrast is checked per component in phase 2.

## Left to the builder
Exact spacing per component, which existing page sections to regroup, the icon choices from Lucide,
skeleton shapes, and the per-phase plan task breakdown.
