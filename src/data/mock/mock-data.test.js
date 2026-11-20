import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { area, booleanValid, booleanWithin } from '@turf/turf'

const here = (f) => resolve(__dirname, f)
const json = (p) => JSON.parse(readFileSync(p, 'utf8'))
const SOURCE = 'Demonstration data – not an actual plantation'

const plantations = json(here('plantations.geojson'))
const records = json(here('plantation-records.json'))
const stats = json(here('dashboard-statistics.json'))
const barangays = json(here('../../../public/data/boundaries/guindulman_barangays.geojson'))
const byName = Object.fromEntries(barangays.features.map((f) => [f.properties.name, f]))

describe('demonstration plantation data', () => {
  test('has 20 features', () => {
    expect(plantations.features).toHaveLength(20)
  })

  test('every feature is clearly labeled as demonstration data', () => {
    for (const f of plantations.features) {
      const p = f.properties
      expect(p.is_demo).toBe(true)
      expect(p.status).toBe('MOCK')
      expect(p.source).toBe(SOURCE)
      expect(p.plantation_code).toMatch(/^DEMO-\d{3}$/)
    }
  })

  test('every polygon is valid and lies inside its named barangay', () => {
    for (const f of plantations.features) {
      expect(f.geometry.type).toBe('Polygon')
      expect(booleanValid(f)).toBe(true)
      const b = byName[f.properties.barangay]
      expect(b, f.properties.barangay).toBeDefined()
      expect(booleanWithin(f, b)).toBe(true)
      expect(f.properties.barangay_psgc).toBe(b.properties.psgc_code)
    }
  })

  test('stated area matches the geometry', () => {
    for (const f of plantations.features) {
      expect(Math.abs(f.properties.area_ha - area(f) / 10000)).toBeLessThan(0.01)
    }
  })

  test('records mirror the feature properties without geometry', () => {
    expect(records).toHaveLength(20)
    expect(records[0]).not.toHaveProperty('geometry')
    expect(records.map((r) => r.id)).toEqual(plantations.features.map((f) => f.properties.id))
  })

  test('statistics are flagged demo and add up to the records', () => {
    expect(stats.is_demo).toBe(true)
    const total = records.reduce((s, r) => s + r.area_ha, 0)
    expect(stats.total_area_ha).toBeCloseTo(total, 2)
    expect(stats.record_count).toBe(records.length)
    expect(stats.barangay_count).toBe(new Set(records.map((r) => r.barangay)).size)
    expect(stats.by_barangay.reduce((s, b) => s + b.record_count, 0)).toBe(records.length)
  })
})
