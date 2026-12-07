import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { expect, test } from 'vitest'
import { asset } from './asset.js'

const root = resolve(__dirname, '../..')
const read = (p) => readFileSync(join(root, p), 'utf8')

test('asset() puts public files under the site base path', () => {
  expect(asset('/media/hero-background.webp', '/')).toBe('/media/hero-background.webp')
  expect(asset('/media/hero-background.webp', '/banana-plantation-mapping/')).toBe(
    '/banana-plantation-mapping/media/hero-background.webp',
  )
  expect(asset('data/x.geojson', '/banana-plantation-mapping/')).toBe('/banana-plantation-mapping/data/x.geojson')
})

test('no script points at a public file from the domain root (breaks under a sub-path)', () => {
  const offenders = []
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name)
      if (e.isDirectory()) walk(p)
      else if (/\.(js|jsx)$/.test(e.name) && !/\.test\./.test(e.name)) {
        if (/['"`]\/(media|data|brand|demo-uploads)\//.test(readFileSync(p, 'utf8'))) {
          offenders.push(relative(root, p).replaceAll('\\', '/'))
        }
      }
    }
  }
  walk(join(root, 'src'))
  expect(offenders).toEqual([])
})

test('the router follows the site base path', () => {
  expect(read('src/main.jsx')).toMatch(/<BrowserRouter basename=\{import\.meta\.env\.BASE_URL\}>/)
})

test('on Vercel, every page address (e.g. /map after a refresh) serves the app', () => {
  expect(existsSync(join(root, 'vercel.json'))).toBe(true)
  const { rewrites } = JSON.parse(read('vercel.json'))
  expect(rewrites).toContainEqual({ source: '/(.*)', destination: '/index.html' })
})
