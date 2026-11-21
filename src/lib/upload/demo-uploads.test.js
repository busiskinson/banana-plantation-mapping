import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test } from 'vitest'
import { parseUpload } from './parse.js'
import { validateFeatures } from './validate.js'
import { loadBoundaries } from '../../test/fixtures.js'

const dir = resolve(__dirname, '../../../public/demo-uploads')
const boundaries = loadBoundaries()
const load = (name) => new File([readFileSync(resolve(dir, name))], name)

test.each([
  ['demo-plantations.geojson', 'geojson'],
  ['demo-plantations.csv', 'csv'],
  ['demo-plantations.kml', 'kml'],
  ['demo-plantations.kmz', 'kmz'],
  ['demo-plantations-shp.zip', 'shp_zip'],
])('%s reads as %s and passes validation, clearly marked DEMO', async (name, format) => {
  const out = await parseUpload(load(name))
  expect(out.format).toBe(format)
  const result = validateFeatures(out.features, boundaries)
  expect(result.rows.flatMap((r) => r.errors)).toEqual([])
  expect(result.rows).toHaveLength(3)
  expect(out.features.every((f) => /DEMO/.test(f.properties.remarks))).toBe(true)
})

test('demo-invalid.geojson shows error handling: 2 bad rows of 3', async () => {
  const result = validateFeatures((await parseUpload(load('demo-invalid.geojson'))).features, boundaries)
  expect(result.errorCount).toBe(2)
  expect(result.rows.flatMap((r) => r.errors)).toEqual(
    expect.arrayContaining(['Polygon is outside the Guindulman boundary.', 'Missing or invalid "date_collected" (use YYYY-MM-DD).']),
  )
})

test('demo-plantations-batch2.geojson: 4 more valid DEMO polygons with their own codes', async () => {
  const out = await parseUpload(load('demo-plantations-batch2.geojson'))
  const result = validateFeatures(out.features, boundaries)
  expect(result.rows.flatMap((r) => r.errors)).toEqual([])
  expect(out.features.map((f) => f.properties.plantation_code)).toEqual(['DEMO-B01', 'DEMO-B02', 'DEMO-B03', 'DEMO-B04'])
  expect(out.features.every((f) => /DEMO/.test(f.properties.remarks))).toBe(true)
})

test('geojson-io-template.geojson: one valid example shape with every property the portal reads, flagged DEMO until edited', async () => {
  const out = await parseUpload(load('geojson-io-template.geojson'))
  expect(out.format).toBe('geojson')
  const result = validateFeatures(out.features, boundaries)
  expect(result.rows.flatMap((r) => r.errors)).toEqual([])
  expect(out.features).toHaveLength(1)
  const p = out.features[0].properties
  expect(Object.keys(p)).toEqual(['plantation_code', 'barangay', 'date_collected', 'variety', 'remarks'])
  expect(p.barangay).toBe('Lombog')
  expect(p.date_collected).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  expect(p.remarks).toMatch(/\bDEMO\b/)
})

const DEMO_VARIETY = {
  'DEMO-U01': 'Lakatan', 'DEMO-U02': 'Saba (Cardaba)', 'DEMO-U03': 'Latundan',
  'DEMO-B01': 'Cavendish', 'DEMO-B02': 'Lakatan', 'DEMO-B03': 'Saba (Cardaba)', 'DEMO-B04': 'Latundan',
}

test.each([
  'demo-plantations.geojson',
  'demo-plantations.csv',
  'demo-plantations.kml',
  'demo-plantations.kmz',
  'demo-plantations-shp.zip',
  'demo-plantations-batch2.geojson',
])('%s gives every feature its banana variety, so demo uploads are coloured on the map', async (name) => {
  const out = await parseUpload(load(name))
  for (const f of out.features) {
    const code = f.properties.plantation_code ?? f.properties.plantation
    expect(f.properties.variety, code).toBe(DEMO_VARIETY[code])
  }
})
