import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { area, booleanValid, booleanWithin } from '@turf/turf'

const here = (f) => resolve(__dirname, f)
const json = (p) => JSON.parse(readFileSync(p, 'utf8'))
const SOURCE = 'Demonstration data – not an actual plantation'
const VARIETIES = ['Lakatan', 'Saba (Cardaba)', 'Latundan', 'Cavendish']

const plantations = json(here('plantations.geojson'))
const records = json(here('plantation-records.json'))
const stats = json(here('dashboard-statistics.json'))
const barangays = json(here('../../../public/data/boundaries/guindulman_barangays.geojson'))
const countByBarangay = () => {
  const c = {}
  for (const f of plantations.features) c[f.properties.barangay] = (c[f.properties.barangay] ?? 0) + 1
  return c
}
const byName = Object.fromEntries(barangays.features.map((f) => [f.properties.name, f]))

describe('demonstration plantation data', () => {
  test('has 32 features', () => {
    expect(plantations.features).toHaveLength(32)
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
    expect(records).toHaveLength(32)
    expect(records[0]).not.toHaveProperty('geometry')
    expect(records.map((r) => r.id)).toEqual(plantations.features.map((f) => f.properties.id))
  })

  test('every feature has a known variety', () => {
    for (const f of plantations.features) expect(VARIETIES).toContain(f.properties.variety)
  })

  test('all 4 varieties appear', () => {
    expect(new Set(plantations.features.map((f) => f.properties.variety))).toEqual(new Set(VARIETIES))
  })

  test('Lombog has at least 2 plantation areas', () => {
    expect(countByBarangay().Lombog).toBeGreaterThanOrEqual(2)
  })

  test('at least 5 barangays have 2 or more areas, none more than 4', () => {
    const counts = Object.values(countByBarangay())
    expect(counts.filter((n) => n >= 2).length).toBeGreaterThanOrEqual(5)
    expect(Math.max(...counts)).toBeLessThanOrEqual(4)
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
