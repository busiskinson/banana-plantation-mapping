# Glass sign-in with show-password — short design

**Status:** approved by the student · **Size:** small change (branch `feat/glass-sign-in`)

## Intent
A transparent glassmorphism sign-in page, and a way for the Municipal Agriculturist to see the password
they typed.

## Approaches (picked: A)
- **A — photo + see-through glass card (picked):** the home plantation photo behind the page with a light
  white veil; the card is white glass at ~40 % with a 20 px blur, so the photo shows through softly.
- B — gradient only: no image behind the glass, so the card would look flat, not glassy.

## Design
- Background: `/media/hero-background.webp` (decorative `img.login__bg`, cover), white veil.
- Card: `rgba(255,255,255,0.42)`, `backdrop-filter: blur(20px) saturate(1.4)`, white 0.6 border, faint
  gold top line, soft shadow, radius 28 px; `@supports` fallback to near-solid white.
- Fields: semi-transparent white, solid white with emerald ring on focus. Text dark green, ≥ 4.5:1.
- Show password: an eye button inside the password field (`aria-label="Show password"`,
  `aria-pressed`), 44 px, keyboard-operable. Hidden by default; hidden again when signing in and when
  the page unmounts. Only the display changes — nothing about sending or storing the password.
- Phones: card full width; photo positioned on the plantation band.
- Unchanged: sign-in behaviour, copy, errors, redirects.
