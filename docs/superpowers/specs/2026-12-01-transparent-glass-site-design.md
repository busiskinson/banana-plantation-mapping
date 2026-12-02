# Transparent glass across the whole site — short design

**Status:** approved by the student · **Size:** small project (branch `feat/glass-site`, built on the glass sign-in)

## Intent
Make every page look like the new sign-in: see-through white glass over the student's plantation photo,
so the site looks premium and consistent.

## Student's answers
- Background behind the glass on other pages: the plantation photo, softly blurred (picked over a
  green/gold light gradient).
- Portal: glass, but tables/forms/dialogs a little more solid so staff can read and type easily.

## Design
- **Page background:** one fixed layer behind every page (`body::before`): the plantation photo
  (`/media/hero-background.webp`, already cached by Home), `blur(6px)`, under a white veil (~0.55). The
  Home hero and the sign-in page keep their sharp photo; the map page keeps the satellite map.
- **Glass tokens:** `--surface` white 0.45, `--surface-strong` white 0.7, glass border white 0.55, top
  highlight, blur 18px. Footer stays forest green.
- **Portal:** sidebar, top bar, KPI cards on glass; `--surface-solid`-like 0.82 for tables, forms and
  dialogs (new token `--surface-read`).
- **Map panels:** `--surface-map` white 0.8 with blur 14px.
- **Readability:** text ≥ 4.5:1 — the contrast test composites each glass level over the darkest and the
  brightest parts the glass can sit on (veiled photo, satellite imagery). `@media (prefers-reduced-
  transparency: reduce)` and browsers without blur get solid surfaces.
- **Performance:** one fixed background image (no per-card images), no nested blurs.

## Way of working (student's request)
Each file opened in VS Code and the change typed in with the typing script; tests shown RED then GREEN in
the Terminal panel; result shown in the browser; full suite, lint, build and a fresh reviewer before merge.
