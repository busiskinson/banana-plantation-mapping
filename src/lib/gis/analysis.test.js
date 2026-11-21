import { describe, expect, test } from 'vitest'
import { transformTranslate } from '@turf/turf'
import {
  areaHa,
  areaKm2,
  barangayAt,
  distanceMeters,
  formatArea,
  formatCoord,
  formatDistance,
  formatHa,
  neighbours,
  perimeterKm,
  shareInside,
} from './analysis.js'
import { labelPoint } from '../../components/map/mapStyle.js'
import { loadBoundaries, loadPlantations } from '../../test/fixtures.js'

const square = {
  type: 'Feature',
  properties: {},
  geometry: { type: 'Polygon', coordinates: [[[0, 0], [0.01, 0], [0.01, 0.01], [0, 0.01], [0, 0]]] },
}
const { barangays } = loadBoundaries()
const plantations = loadPlantations()
const byName = (n) => barangays.features.find((f) => f.properties.name === n)

describe('measurements', () => {
  test('area of a 0.01° square at the equator is about 1.24 km² (124 ha)', () => {
    expect(areaKm2(square)).toBeCloseTo(1.2364, 2)
    expect(areaHa(square)).toBeCloseTo(areaKm2(square) * 100, 6)
  })

  test('perimeter of that square is about 4.45 km', () => {
    expect(Math.abs(perimeterKm(square) - 4.45)).toBeLessThan(0.02)
  })

  test('distance between two points 0.1° of longitude apart at 9.7° N is about 10.97 km', () => {
    expect(Math.abs(distanceMeters([124.4, 9.7], [124.5, 9.7]) - 10970)).toBeLessThan(30)
  })
})

describe('formatting', () => {
  test('distances under 1 km are whole metres, longer ones km with 2 decimals', () => {
    expect(formatDistance(850.4)).toBe('850 m')
    expect(formatDistance(1250)).toBe('1.25 km')
  })

  test('areas show km² and hectares', () => {
    expect(formatArea(1.2364)).toBe('1.24 km² · 123.64 ha')
    expect(formatHa(1234.5)).toBe('1,234.50 ha')
  })

  test('coordinates use 5 decimals with N/S and E/W', () => {
    expect(formatCoord(9.765432, 124.487654)).toBe('9.76543° N, 124.48765° E')
    expect(formatCoord(-9.5, -124.25)).toBe('9.50000° S, 124.25000° W')
  })
})

describe('spatial relationships on the real Guindulman boundaries', () => {
  test('a point inside Lombog is found in Lombog; a point at sea is in no barangay', () => {
    expect(barangayAt(labelPoint(byName('Lombog')), barangays).properties.name).toBe('Lombog')
    expect(barangayAt([124.6, 9.7], barangays)).toBeNull()
  })

  test('Lombog has neighbours, not including itself', () => {
    const n = neighbours(byName('Lombog'), barangays)
    expect(n.length).toBeGreaterThan(0)
    expect(n).not.toContain('Lombog')
    expect(n).toEqual([...n].sort())
  })

  test('every barangay has at least one neighbour', () => {
    for (const b of barangays.features) expect(neighbours(b, barangays).length, b.properties.name).toBeGreaterThan(0)
  })

  test('every demo plantation lies fully inside its own barangay', () => {
    for (const p of plantations.features) {
      const b = barangays.features.find((f) => f.properties.psgc_code === p.properties.barangay_psgc)
      expect(Math.abs(shareInside(p, b) - 100), p.properties.plantation_code).toBeLessThan(0.5)
    }
  })

  test('a plantation moved partly outside its barangay reports a share between 1 and 99 %', () => {
    const p = plantations.features[0]
    const b = barangays.features.find((f) => f.properties.psgc_code === p.properties.barangay_psgc)
    // Move it far enough to straddle the edge: try increasing shifts until it is partly outside.
    let share = 100
    for (let km = 0.05; km < 5 && share > 99; km += 0.05) share = shareInside(transformTranslate(p, km, 90), b)
    expect(share).toBeGreaterThan(1)
    expect(share).toBeLessThan(99)
  })
})
