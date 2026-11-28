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
  expect(tok('--c-bg')).toBe('#080d0a')
  expect(tok('--c-forest')).toBe('#06140d')
  expect(tok('--c-green-2')).toBe('#10251a')
  expect(tok('--c-gold')).toBe('#d4af37')
  expect(tok('--c-gold-light')).toBe('#f5d76e')
  expect(tok('--c-lime')).toBe('#b7e532')
  expect(tok('--c-text')).toBe('#f5f5f5')
  expect(tok('--c-muted')).toBe('#a7b2a9')
  expect(tok('--c-apricot')).toBe('#e9a86b')
  expect(tok('--c-cta-ink')).toBe('#1a1405')
})

test('glass, motion and radii tokens match the spec', () => {
  expect(raw('--surface-glass')).toBe('rgb(16 37 26 / 0.55)')
  expect(raw('--surface-glass-strong')).toBe('rgb(16 37 26 / 0.78)')
  expect(raw('--glass-border')).toBe('rgb(245 245 245 / 0.08)')
  expect(raw('--blur-chrome')).toBe('16px')
  expect(raw('--blur-map')).toBe('10px')
  expect(raw('--surface-map')).toBe('rgb(8 18 13 / 0.86)')
  expect(raw('--ease-out')).toBe('cubic-bezier(0.22, 1, 0.36, 1)')
  expect([raw('--dur-fast'), raw('--dur'), raw('--dur-slow')]).toEqual(['150ms', '250ms', '400ms'])
  expect([raw('--radius-sm'), raw('--radius'), raw('--radius-lg'), raw('--radius-xl')]).toEqual(['8px', '12px', '16px', '24px'])
})

test('semantic names point at the palette', () => {
  expect(raw('--text')).toBe('var(--c-text)')
  expect(raw('--text-muted')).toBe('var(--c-muted)')
  expect(raw('--demo')).toBe('var(--c-apricot)')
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

const ALIAS_USE = /var\(\s*--(bg|surface|surface-2|border|primary|primary-hover|earth|gold|shadow)\s*[,)]/

test('old alias names are retired everywhere', () => {
  for (const n of ['--bg', '--surface', '--surface-2', '--border', '--primary', '--primary-hover', '--earth', '--gold', '--shadow']) {
    expect(raw(n), n).toBeUndefined()
  }
  expect(usesOf(ALIAS_USE)).toEqual([])
})

test('the alias check also catches fallbacks and spaces', () => {
  for (const s of ['var(--gold)', 'var(--gold, #fff)', 'var( --border )']) expect(s).toMatch(ALIAS_USE)
  expect('var(--gold-light)').not.toMatch(ALIAS_USE)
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
  ['muted on map panel over white imagery', '#a7b2a9', over([8, 18, 13, 0.86], '#ffffff')],
  ['text on map panel over white imagery', '#f5f5f5', over([8, 18, 13, 0.86], '#ffffff')],
])('%s is at least 4.5:1', (_n, fg, bg) => {
  expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5)
})
