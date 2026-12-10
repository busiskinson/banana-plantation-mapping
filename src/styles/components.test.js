import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { expect, test } from 'vitest'

const root = resolve(__dirname, '../..')
const read = (p) => readFileSync(join(root, p), 'utf8')
const rel = (p) => relative(root, p).replaceAll('\\', '/')

/** Every .css file under the given repo-relative folders. */
function cssUnder(dirs) {
  const out = []
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name)
      if (e.isDirectory()) walk(p)
      else if (e.name.endsWith('.css')) out.push(rel(p))
    }
  }
  for (const d of dirs) walk(join(root, d))
  return out
}

/** Files that define the selector at the start of a line, e.g. ".field {". */
const filesDefining = (sel) =>
  cssUnder(['src']).filter((f) => read(f).split(/\r?\n/).some((l) => l.startsWith(sel)))

const count = (s, re) => (s.match(re) ?? []).length

test('btn, field and notice are defined only in components.css', () => {
  for (const sel of ['.field {', '.notice {', '.field-error {', '.btn {', '.notice--error {', '.notice--warn {', '.notice--success {']) {
    expect(filesDefining(sel), sel).toEqual(['src/styles/components.css'])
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
  expect(main.indexOf('styles/global.css')).toBeGreaterThan(main.indexOf('styles/tokens.css'))
  expect(main.indexOf('styles/components.css')).toBeGreaterThan(main.indexOf('styles/global.css'))
})

test('public CSS no longer hard-codes the old gold, surfaces or text colours', () => {
  const files = cssUnder(['src/components/home', 'src/components/layout', 'src/pages']).filter(
    (f) => !f.endsWith('MapPage.css'), // map chrome is phase 2
  )
  for (const f of files) expect(read(f), f).not.toMatch(/201 162 39|#c9a227|#163f2c|#161d1a|14 19 17|242 241 236|#1a1606/i)
})

test('buttons keep the keyboard focus ring after the variants set their own shadow', () => {
  const css = read('src/styles/components.css')
  const ring = css.search(/\.btn:focus-visible[^{]*\{[^}]*box-shadow:[^}]*var\(--focus-ring\)/)
  expect(ring).toBeGreaterThan(css.indexOf('.btn-primary:hover'))
  expect(ring).toBeGreaterThan(css.indexOf('.btn-secondary:hover'))
})

test('shared primitives do not reuse class names the portal already owns', () => {
  const css = read('src/styles/components.css')
  expect(css).not.toMatch(/^\.switch\b/m)
})

test('the demo banner keeps a near-opaque fill so its text stays readable over imagery', () => {
  const css = read('src/components/DemoDataBadge.css')
  const banner = css.slice(css.indexOf('.demo-badge--banner {'))
  const alpha = Number(banner.match(/background:\s*rgb\([\d\s]+\/\s*([\d.]+)\)/)?.[1])
  expect(alpha).toBeGreaterThanOrEqual(0.92)
})

test('map chrome uses the map panel surface and the map blur only', () => {
  const css = read('src/pages/MapPage.css')
  expect(css).toMatch(/var\(--surface-map\)/)
  expect(css).not.toMatch(/--blur-chrome/)
  expect(count(css, /(?<!-webkit-)backdrop-filter:/g)).toBe(count(css, /-webkit-backdrop-filter:/g))
  expect(css).toMatch(/@supports not \(\(backdrop-filter: blur\(1px\)\) or \(-webkit-backdrop-filter: blur\(1px\)\)\)/)
})

test('map CSS no longer hard-codes the old palette', () => {
  expect(read('src/pages/MapPage.css')).not.toMatch(/201 162 39|#c9a227|14 19 17|242 241 236|#0e1311|22 29 26|#1f2824|#f4d77a/i)
})

test('map controls switch motion off under reduced motion', () => {
  expect(read('src/pages/MapPage.css')).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*transition: none/)
})

test('portal tables, dialogs and the danger button are defined once, in components.css', () => {
  for (const sel of ['.table-wrap {', '.data-table {', '.dialog-backdrop {', '.dialog {', '.dialog__actions {', '.btn-danger {']) {
    expect(filesDefining(sel), sel).toEqual(['src/styles/components.css'])
  }
})

test('native selects render light and opaque', () => {
  const css = read('src/styles/components.css')
  expect(css).toMatch(/:root\s*\{[^}]*color-scheme:\s*light/)
  expect(css).toMatch(/\.field select\s*\{[^}]*background:\s*var\(--surface-solid\)/)
  expect(css).not.toMatch(/^\.empty-state\b/m)
})

test('dialogs animate open and stay still under reduced motion', () => {
  const css = read('src/styles/components.css')
  expect(css).toMatch(/\.dialog\s*\{[^}]*animation:/)
  expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*\.dialog[\s\S]*animation: none/)
})

test('portal CSS no longer hard-codes the old palette', () => {
  for (const f of cssUnder(['src/portal'])) {
    expect(read(f), f).not.toMatch(/#7fc49b|#0e1311|31 92 63|242 241 236|201 162 39|#1a1407|#1a0b07|#ef7a66/i)
  }
})

test('a submission card can shrink, so its table scrolls inside instead of widening the page', () => {
  expect(read('src/portal/pages/SubmissionsPage.css')).toMatch(/\.subs__card\s*\{[^}]*min-width:\s*0/)
})

test('small buttons and table selects reach 44px on touch screens', () => {
  const css = read('src/styles/components.css')
  expect(css).toMatch(/@media \(pointer: coarse\)\s*\{[^}]*\.btn-sm[^{]*\{[^}]*min-height:\s*44px/)
  expect(read('src/portal/pages/admin/UsersPage.css')).toMatch(/@media \(pointer: coarse\)[\s\S]*\.data-table select[^{]*\{[^}]*min-height:\s*44px/)
})

test('disabled zoom buttons look disabled, and the unused popup close-button rule is gone', () => {
  const css = read('src/pages/MapPage.css')
  expect(css).toMatch(/\.leaflet-bar a\.leaflet-disabled[^{]*\{[^}]*opacity/)
  expect(css).not.toMatch(/leaflet-popup-close-button/)
})

test('skeleton rows are counted without the hidden label', () => {
  const css = read('src/styles/components.css')
  expect(css).not.toMatch(/loading-block__item:nth-child\(3n\)/)
  expect(css).toMatch(/loading-block__item:nth-child\(3n \+ 1\)/)
})

test('every portal page uses the skeleton loader, not a plain Loading line', () => {
  const pages = ['src/portal/pages/VerificationPage.jsx', 'src/portal/pages/RecordsPage.jsx', 'src/portal/pages/admin/UsersPage.jsx']
  for (const p of pages) {
    const src = read(p)
    expect(src, p).not.toMatch(/className="muted">Loading/)
    expect(src, p).toMatch(/<LoadingBlock/)
  }
})

test('no dark-era tokens or dark literal colours remain in any stylesheet', () => {
  const dark = /var\(--(c-bg|c-green-2|c-lime|c-text|c-cta-ink|c-apricot|accent-2|surface-glass|surface-glass-strong|glass-border|glass-highlight|glow-lime)\)|rgb\((8 13 10|8 18 13|16 37 26|4 8 6|245 245 245|183 229 50)/
  for (const f of cssUnder(['src'])) expect(read(f), f).not.toMatch(dark)
})

test('buttons: green primary with white text, white glass secondary, gold CTA', () => {
  const css = read('src/styles/components.css')
  expect(css).toMatch(/\.btn-primary\s*\{[^}]*var\(--grad-brand\)[^}]*var\(--on-brand\)/)
  expect(css).toMatch(/\.btn-secondary\s*\{[^}]*var\(--surface[^)]*\)[^}]*var\(--brand\)/)
  expect(css).toMatch(/\.btn-gold\s*\{[^}]*var\(--grad-cta\)[^}]*var\(--cta-ink\)/)
})


test('barangay names on the satellite map are white with a dark halo (not the page text colour)', () => {
  for (const f of ['src/pages/MapPage.css', 'src/portal/components/DrawMap.css']) {
    expect(read(f), f).toMatch(/\.barangay-label\s*\{[^}]*color:\s*var\(--c-white\)/)
  }
})

test('maps keep a dark base behind the tiles, so light lines stay visible when imagery is missing', () => {
  for (const f of ['src/pages/MapPage.css', 'src/portal/components/DrawMap.css', 'src/portal/components/PreviewMap.css']) {
    expect(read(f), f).not.toMatch(/background:\s*var\(--bg\)/)
    expect(read(f), f).toMatch(/background:\s*var\(--map-base\)/)
  }
})

test('map popups and the info panel have the light dashboard accents', () => {
  const css = read('src/pages/MapPage.css')
  // A top border stays put while the panel scrolls (an inset shadow let text slide over it).
  expect(css).toMatch(/\.info-panel\s*\{[^}]*border-top:\s*3px solid var\(--brand-2\)/)
  expect(css).not.toMatch(/inset 0 3px 0 var\(--brand-2\)/)
  expect(css).toMatch(/\.map-page \.leaflet-bar\s*\{[^}]*border-radius:\s*var\(--radius-pill\)/)
})

test('no old dark-era gold, apricot or red literals remain in any stylesheet', () => {
  for (const f of cssUnder(['src'])) expect(read(f), f).not.toMatch(/rgb\((212 175 55|233 168 107|229 101 79)\b/)
})

test('small labels on map panels use the dark brand green (emerald is too light over dark imagery)', () => {
  expect(read('src/pages/MapPage.css')).toMatch(/\.info-panel__kind\s*\{[^}]*color:\s*var\(--brand\)/)
})

test('layer switches stay visible in forced-colours (Windows High Contrast) mode', () => {
  const css = read('src/pages/MapPage.css')
  expect(css).toMatch(/@media \(forced-colors: active\)[\s\S]*\.layer-panel__switch/)
  expect(css).toMatch(/\.layer-panel__switch:focus-visible\s*\{[^}]*outline:\s*2px solid transparent/)
})

test('the imagery legend swatch does not download the large satellite photo', () => {
  const css = read('src/pages/MapPage.css')
  const rule = css.slice(css.indexOf('.legend-swatch--imagery'), css.indexOf('}', css.indexOf('.legend-swatch--imagery')))
  expect(rule).not.toMatch(/\.jpg|\.webp|url\(/)
})

test('an off layer switch has a clear edge and thumb (not only a faint tint)', () => {
  const css = read('src/pages/MapPage.css')
  expect(css).toMatch(/\.layer-panel__switch\s*\{[^}]*border:\s*1px solid var\(--text-muted\)/)
  expect(css).toMatch(/\.layer-panel__switch::after\s*\{[^}]*background:\s*var\(--text-muted\)/)
})

test('the focused zoom button gets its own round focus ring, not clipped by the pill bar', () => {
  expect(read('src/pages/MapPage.css')).toMatch(/\.map-page \.leaflet-bar a:focus-visible\s*\{[^}]*border-radius:\s*var\(--radius-pill\)/)
})

test('map layer rows are at least 44px tall (tap target)', () => {
  expect(read('src/pages/MapPage.css')).toMatch(/\.layer-panel__item\s*\{[^}]*min-height:\s*44px/)
})

test('on phones the bar chart keeps a readable size and scrolls sideways instead of shrinking', () => {
  expect(read('src/portal/components/BarChart.css')).toMatch(/\.bar-chart\s*\{[^}]*min-width:\s*560px/)
  expect(read('src/portal/components/BarChart.css')).toMatch(/\.bar-chart__scroll\s*\{[^}]*overflow-x:\s*auto/)
})

test('the sign-in card is dark frosted glass with a blur and a solid fallback', () => {
  const css = read('src/pages/LoginPage.css')
  expect(css).toMatch(/\.login__card\s*\{[^}]*background:\s*var\(--surface-strong\)/)
  expect(css).toMatch(/\.login__card\s*\{[^}]*backdrop-filter:\s*blur\(var\(--blur-chrome\)\)/)
  expect(css).toMatch(/@supports not[\s\S]*\.login__card/)
})

test('the blurred plantation photo sits behind every page, under a white veil', () => {
  const css = read('src/styles/global.css')
  expect(css).toMatch(/body::before\s*\{[^}]*position:\s*fixed[^}]*hero-background\.webp/)
  expect(css).toMatch(/body::after\s*\{[^}]*background:\s*var\(--page-veil\)/)
})

test('tables and dialogs use the more solid reading glass', () => {
  const css = read('src/styles/components.css')
  expect(css).toMatch(/\.table-wrap\s*\{[^}]*background:\s*var\(--surface-read\)/)
  expect(css).toMatch(/\.dialog\s*\{[^}]*background:\s*var\(--surface-read\)/)
})

test('people who ask for less transparency get solid surfaces and no photo showing through', () => {
  const block = read('src/styles/global.css').match(/@media \(prefers-reduced-transparency: reduce\)\s*\{([\s\S]*?)\n\}/)
  expect(block).not.toBeNull()
  for (const t of ['--surface', '--surface-strong', '--surface-read', '--surface-map']) {
    expect(block[1]).toMatch(new RegExp(`${t}:\\s*var\\(--c-white\\)`))
  }
  expect(block[1]).toMatch(/--page-veil:\s*var\(--c-soft\)/)
})

test('green text uses the darker green ink, never plain emerald (too faint on glass)', () => {
  const offenders = cssUnder(['src']).filter((f) => /^\s*color:\s*var\(--brand-2\)/m.test(read(f)))
  expect(offenders).toEqual([])
})

test('the header and the homepage map card use the stronger glass', () => {
  expect(read('src/components/layout/SiteHeader.css')).toMatch(/\.site-header\s*\{[^}]*background:\s*var\(--surface-strong\)/)
  const hero = read('src/components/home/SatelliteSection.css')
  expect(hero).toMatch(/\.hero-map\s*\{[^}]*background:\s*var\(--surface-strong\)/)
  expect(hero).toMatch(/\.hero__credits\s*\{[^}]*background:\s*var\(--surface-read\)/)
})

test('on wide screens the portal sidebar is frosted glass like the top bar', () => {
  const css = read('src/portal/PortalLayout.css')
  expect(css).toMatch(/@media \(min-width: 1024px\)[\s\S]*\.portal__sidebar\.is-open\s*\{[^}]*backdrop-filter:\s*blur\(var\(--blur-chrome\)\)/)
})

test('the cinematic homepage theme is scoped to .cinema and leaves the light tokens alone', () => {
  const css = read('src/styles/cinema.css')
  expect(css).toMatch(/^\.cinema\s*\{[^}]*--bg:/m)
  expect(css).toMatch(/\.cinema\s*\{[^}]*color-scheme:\s*dark/)
  expect(css).not.toMatch(/^:root/m)
  expect(read('src/main.jsx').indexOf('styles/cinema.css')).toBeGreaterThan(read('src/main.jsx').indexOf('styles/components.css'))
})

test('parallax photo layers only animate transforms, and the scroll cue stops under reduced motion', () => {
  const hero = read('src/components/home/HeroSection.css')
  expect(read('src/components/home/scenery/PhotoLayer.css')).toMatch(/\.photo-layer\s*\{[^}]*will-change:\s*transform/)
  expect(hero).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*\.hero__cue svg[\s\S]*animation: none/)
  expect(hero).not.toMatch(/(?<!backdrop-)filter:\s*blur/)
})
