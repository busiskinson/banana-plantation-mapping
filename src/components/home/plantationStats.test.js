import { expect, test } from 'vitest'
import { summarize } from './plantationStats.js'

const f = (variety, barangay, area_ha, is_demo = false) => ({ type: 'Feature', properties: { variety, barangay, area_ha, is_demo }, geometry: null })

test('totals, by variety and by barangay, sorted by area', () => {
  const s = summarize([f('Lakatan', 'Bato', 1.2), f('Lakatan', 'Bato', 0.8), f('Saba (Cardaba)', 'Basdio', 2.5)])
  expect(s.total).toEqual({ count: 3, ha: 4.5 })
  expect(s.byVariety.map((v) => [v.name, v.count, v.ha])).toEqual([
    ['Saba (Cardaba)', 1, 2.5],
    ['Lakatan', 2, 2],
  ])
  expect(s.byVariety[0].color).toBe('#F08A4B')
  expect(s.byBarangay.map((b) => [b.name, b.count, b.ha])).toEqual([
    ['Basdio', 1, 2.5],
    ['Bato', 2, 2],
  ])
  expect(s.isDemo).toBe(false)
})

test('a plantation without a variety counts as Not recorded', () => {
  expect(summarize([f(undefined, 'Bato', 1)]).byVariety[0].name).toBe('Not recorded')
})

test('demo flag is set when any plantation is demonstration data', () => {
  expect(summarize([f('Lakatan', 'Bato', 1), f('Lakatan', 'Bato', 1, true)]).isDemo).toBe(true)
})

test('missing areas count as zero hectares, empty input gives empty lists', () => {
  expect(summarize([f('Lakatan', 'Bato', null)]).total).toEqual({ count: 1, ha: 0 })
  expect(summarize([])).toEqual({ total: { count: 0, ha: 0 }, byVariety: [], byBarangay: [], isDemo: false, missingArea: 0 })
})

test('a blank barangay is shown as "Barangay not recorded" and missing areas are counted', () => {
  const s = summarize([f('Lakatan', '  ', 1), f('Lakatan', 'Bato', null), f('Lakatan', 'Bato', 2)])
  expect(s.byBarangay.map((b) => b.name)).toEqual(['Bato', 'Barangay not recorded'])
  expect(s.missingArea).toBe(1)
})
