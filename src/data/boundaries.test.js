import { readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { booleanPointInPolygon, pointOnFeature } from '@turf/turf'

const dir = resolve(__dirname, '../../public/data/boundaries')
const SOURCE = 'NAMRIA / PSA via OCHA HDX (CC BY-IGO)'
const read = (f) => JSON.parse(readFileSync(resolve(dir, f), 'utf8'))

describe('official Guindulman boundaries', () => {
  const muni = read('guindulman_municipality.geojson')
  const brgys = read('guindulman_barangays.geojson')

  test('municipality file has exactly one Guindulman feature', () => {
    expect(muni.type).toBe('FeatureCollection')
    expect(muni.features).toHaveLength(1)
    expect(muni.features[0].properties.name).toBe('Guindulman')
  })

  test('every barangay has a name and PSGC code', () => {
    expect(brgys.features.length).toBeGreaterThanOrEqual(1)
    for (const f of brgys.features) {
      expect(f.properties.name).toMatch(/\S/)
      expect(f.properties.psgc_code).toMatch(/\S/)
      expect(f.properties.municipality).toBe('Guindulman')
    }
  })

  test('a point on every barangay lies inside the municipality', () => {
    for (const f of brgys.features) {
      expect(booleanPointInPolygon(pointOnFeature(f), muni.features[0])).toBe(true)
    }
  })

  test('every feature carries the exact source attribution', () => {
    for (const f of [...muni.features, ...brgys.features]) {
      expect(f.properties.source).toBe(SOURCE)
    }
  })

  test('files are small enough for the browser', () => {
    for (const f of ['guindulman_municipality.geojson', 'guindulman_barangays.geojson']) {
      expect(statSync(resolve(dir, f)).size).toBeLessThan(1_000_000)
    }
  })
})
