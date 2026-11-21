import { expect, test } from 'vitest'
import { barangayMeasurements, plantationMeasurements } from './selectionMeasurements.js'
import { loadBoundaries, loadPlantations } from '../../test/fixtures.js'

const { barangays } = loadBoundaries()
const plantation = loadPlantations().features[0]
const home = barangays.features.find((b) => b.properties.psgc_code === plantation.properties.barangay_psgc)
const broken = { type: 'Feature', properties: { psgc_code: 'x' }, geometry: { type: 'Polygon', coordinates: [[[124.4, 9.7], [124.41, 9.7]]] } }

test('valid features get their calculated measurements', () => {
  const b = barangayMeasurements(home, barangays)
  expect(b.areaKm2).toBeGreaterThan(0)
  expect(b.perimeterKm).toBeGreaterThan(0)
  expect(b.neighbours.length).toBeGreaterThan(0)
  const p = plantationMeasurements(plantation, home)
  expect(p.areaHa).toBeGreaterThan(0)
  expect(p.perimeterM).toBeGreaterThan(0)
  expect(p.sharePct).toBeGreaterThan(99)
})

test('a broken polygon gives no measurements instead of crashing the page', () => {
  expect(barangayMeasurements(broken, barangays)).toBeNull()
  expect(plantationMeasurements({ ...broken, geometry: null }, home)).toBeNull()
})

test('a plantation whose barangay is unknown still gets area and perimeter, with 0 % inside', () => {
  expect(plantationMeasurements(plantation, null)).toMatchObject({ sharePct: 0 })
})
