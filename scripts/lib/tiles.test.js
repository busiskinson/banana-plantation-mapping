import { expect, test } from 'vitest'
import { lngLatToTile, tileBoundsLngLat } from './tiles.mjs'

test('Guindulman at zoom 13 is the same tile the map loads (x 6928, y 3872)', () => {
  expect(lngLatToTile(124.48, 9.77, 13)).toEqual({ x: 6928, y: 3872 })
})

test('a tile’s bounds contain the point it was computed from', () => {
  const [w, s, e, n] = tileBoundsLngLat(6928, 3872, 13)
  expect(w).toBeLessThanOrEqual(124.48)
  expect(e).toBeGreaterThan(124.48)
  expect(s).toBeLessThanOrEqual(9.77)
  expect(n).toBeGreaterThan(9.77)
})

test('the zoom-0 tile covers the whole Web Mercator world', () => {
  const [w, s, e, n] = tileBoundsLngLat(0, 0, 0)
  expect(w).toBe(-180)
  expect(e).toBe(180)
  expect(n).toBeCloseTo(85.0511, 3)
  expect(s).toBeCloseTo(-85.0511, 3)
})
