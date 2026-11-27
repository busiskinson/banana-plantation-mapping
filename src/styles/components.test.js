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
