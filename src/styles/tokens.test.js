import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { expect, test } from 'vitest'

const css = readFileSync(resolve(__dirname, 'tokens.css'), 'utf8')

/** The raw value of a custom property, as written. */
const raw = (name) => {
  const m = css.match(new RegExp(`${name}:\\s*([^;]+);`))
  return m ? m[1].trim() : undefined
}
const tok = (name) => raw(name)?.toLowerCase()

const hex = (h) => {
  const s = h.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16))
}
const lin = (c) => {
  const v = c / 255
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}
const luminance = (rgb) => 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2])
const toRgb = (c) => (typeof c === 'string' ? hex(c) : c)
const ratio = (fg, bg) => {
  const [a, b] = [luminance(toRgb(fg)), luminance(toRgb(bg))].sort((x, y) => y - x)
  return (a + 0.05) / (b + 0.05)
}
/** An rgba colour composited over a solid background. */
const over = ([r, g, b, a], bg) => hex(bg).map((c, i) => [r, g, b][i] * a + c * (1 - a))

test('raw palette matches the spec exactly', () => {
  expect(tok('--c-white')).toBe('#ffffff')
  expect(tok('--c-soft')).toBe('#f8faf7')
  expect(tok('--c-forest')).toBe('#123d2a')
  expect(tok('--c-emerald')).toBe('#1e7a45')
  expect(tok('--c-deep')).toBe('#092719')
  expect(tok('--c-gold')).toBe('#d8ad32')
  expect(tok('--c-gold-light')).toBe('#f5d76e')
  expect(raw('--surface')).toBe('rgba(255, 255, 255, 0.72)')
})

test('motion and radii tokens match the spec', () => {
  expect(raw('--blur-chrome')).toBe('16px')
  expect(raw('--blur-map')).toBe('10px')
  expect(raw('--ease-out')).toBe('cubic-bezier(0.22, 1, 0.36, 1)')
  expect([raw('--dur-fast'), raw('--dur'), raw('--dur-slow')]).toEqual(['150ms', '250ms', '400ms'])
  expect([raw('--radius-sm'), raw('--radius'), raw('--radius-lg'), raw('--radius-xl')]).toEqual(['8px', '12px', '16px', '24px'])
})

test('semantic names point at the palette', () => {
  expect(raw('--text')).toBe('var(--c-ink)')
  expect(raw('--text-muted')).toBe('var(--c-muted)')
  expect(raw('--brand')).toBe('var(--c-forest)')
  expect(raw('--brand-2')).toBe('var(--c-emerald)')
  expect(raw('--accent')).toBe('var(--c-gold)')
  expect(raw('--demo')).toBe('var(--c-amber)')
})

const glassOverGreen = over([255, 255, 255, 0.72], '#1e7a45')
const mapPanelOverDark = over([255, 255, 255, 0.92], '#000000')

test.each([
  ['text on white', '--c-ink', '#ffffff'],
  ['text on soft white', '--c-ink', '#f8faf7'],
  ['muted on white', '--c-muted', '#ffffff'],
  ['muted on glass white over green imagery', '--c-muted', glassOverGreen],
  ['muted on a map panel over dark imagery', '--c-muted', mapPanelOverDark],
  ['emerald on white', '--c-emerald', '#ffffff'],
  ['accent text on white', '--accent-ink', '#ffffff'],
  ['demo on white', '--c-amber', '#ffffff'],
  ['danger on white', '--c-red', '#ffffff'],
])('%s is at least 4.5:1', (_n, token, bg) => {
  expect(ratio(tok(token), bg)).toBeGreaterThanOrEqual(4.5)
})

test.each([
  ['white on forest', '#ffffff', '--c-forest'],
  ['white on emerald', '#ffffff', '--c-emerald'],
  ['CTA ink on gold', '--c-deep', '--c-gold'],
  ['CTA ink on light gold', '--c-deep', '--c-gold-light'],
])('%s is at least 4.5:1', (_n, fg, bg) => {
  const v = (x) => (x.startsWith('--') ? tok(x) : x)
  expect(ratio(v(fg), v(bg))).toBeGreaterThanOrEqual(4.5)
})

test('headings use Inter and Playfair Display is gone', () => {
  expect(raw('--font-display')).toMatch(/^'Inter'/)
  const main = readFileSync(resolve(__dirname, '../main.jsx'), 'utf8')
  expect(main).toMatch(/@fontsource\/inter\/800\.css/)
  expect(main).not.toMatch(/playfair/i)
})

/** Repo-relative paths of .css/.js/.jsx files under src whose text matches re. */
function usesOf(re) {
  const root = resolve(__dirname, '../..')
  const out = []
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const full = join(d, e.name)
      if (e.isDirectory()) walk(full)
      else if (/\.(css|jsx?)$/.test(e.name) && !e.name.endsWith('.test.js') && re.test(readFileSync(full, 'utf8'))) {
        out.push(relative(root, full).replaceAll('\\', '/'))
      }
    }
  }
  walk(join(root, 'src'))
  return out
}

const ALIAS_USE = /var\(\s*--(surface-2|primary|primary-hover|earth|gold|shadow)\s*[,)]/

test('old alias names are retired everywhere', () => {
  for (const n of ['--surface-2', '--primary', '--primary-hover', '--earth', '--gold', '--shadow']) {
    expect(raw(n), n).toBeUndefined()
  }
  expect(usesOf(ALIAS_USE)).toEqual([])
})

test('the alias check also catches fallbacks and spaces', () => {
  for (const s of ['var(--gold)', 'var(--gold, #fff)', 'var( --earth )']) expect(s).toMatch(ALIAS_USE)
  expect('var(--gold-light)').not.toMatch(ALIAS_USE)
})

test('the map base behind the tiles is dark enough for the light map lines', () => {
  expect(ratio('#f5f5f5', tok('--map-base'))).toBeGreaterThanOrEqual(4.5)
})

test('package.json has no Playfair font and main.jsx loads Inter 800 italic', () => {
  const pkg = readFileSync(resolve(__dirname, '../../package.json'), 'utf8')
  expect(pkg).not.toMatch(/playfair/i)
  expect(readFileSync(resolve(__dirname, '../main.jsx'), 'utf8')).toMatch(/@fontsource\/inter\/800-italic\.css/)
})

test('approved status badge text on its own 10 % emerald tint over white is at least 4.5:1', () => {
  expect(ratio(tok('--c-emerald'), over([30, 122, 69, 0.1], '#ffffff'))).toBeGreaterThanOrEqual(4.5)
})

test('map JS colours come from the same palette as the tokens', async () => {
  const { COLORS } = await import('../components/map/mapStyle.js')
  expect(COLORS.gold.toLowerCase()).toBe(tok('--c-gold'))
  expect(COLORS.background.toLowerCase()).toBe(tok('--map-base'))
})

test('regular italic text uses the real Inter italic face', () => {
  expect(readFileSync(resolve(__dirname, '../main.jsx'), 'utf8')).toMatch(/@fontsource\/inter\/400-italic\.css/)
})
