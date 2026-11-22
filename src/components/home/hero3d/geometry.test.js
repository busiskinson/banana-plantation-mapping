import { expect, test } from 'vitest'
import { bbox } from '@turf/turf'
import { fitScale, makeProjector, mercatorUV, outerRings } from './geometry.js'
import { loadBoundaries } from '../../../test/fixtures.js'

const { municipality } = loadBoundaries()
const muniBbox = bbox(municipality)

test('the projector puts the bbox centre at the origin, east = +x, north = +y, in metres', () => {
  const project = makeProjector([124.4, 9.7, 124.5, 9.8])
  const [cx, cy] = project(124.45, 9.75)
  expect(cx).toBeCloseTo(0, 6)
  expect(cy).toBeCloseTo(0, 6)
  const [ex] = project(124.5, 9.75)
  const [, ny] = project(124.45, 9.8)
  expect(ex).toBeGreaterThan(0)
  expect(ny).toBeGreaterThan(0)
  const [x1] = project(124.46, 9.75)
  expect(Math.abs(x1 - cx - 1097)).toBeLessThan(5) // 0.01° of longitude at 9.75° N ≈ 1097 m
})

test('outerRings returns the closed outer ring(s) of the real municipality', () => {
  const rings = outerRings(municipality.features[0])
  expect(rings.length).toBeGreaterThanOrEqual(1)
  for (const r of rings) {
    expect(r.length).toBeGreaterThan(10)
    expect(r[0]).toEqual(r[r.length - 1])
  }
})

test('mercatorUV maps the image corners to 0/1 and is Web-Mercator (not linear) in latitude', () => {
  const img = [124.365234375, 9.709057068618213, 124.541015625, 9.838979375579338]
  expect(mercatorUV(img[0], img[1], img)).toEqual([0, 0])
  const [u1, v1] = mercatorUV(img[2], img[3], img)
  expect(u1).toBeCloseTo(1, 9)
  expect(v1).toBeCloseTo(1, 9)
  const midLat = (img[1] + img[3]) / 2
  const [, vMid] = mercatorUV((img[0] + img[2]) / 2, midLat, img)
  expect(vMid).toBeGreaterThan(0.49)
  expect(vMid).toBeLessThan(0.51)
  expect(vMid).not.toBe(0.5)
  // the municipality lies inside the baked image
  const [a, b] = mercatorUV(muniBbox[0], muniBbox[1], img)
  const [c, d] = mercatorUV(muniBbox[2], muniBbox[3], img)
  for (const t of [a, b, c, d]) expect(t >= 0 && t <= 1).toBe(true)
})

test('fitScale: a wider screen fits a larger model (the tile fills width-limited views)', () => {
  expect(fitScale(1920, 1080, 1.4)).toBeGreaterThan(fitScale(375, 812, 1.4))
  expect(fitScale(1000, 1000, 1)).toBeGreaterThan(0)
})

test('makeUnprojector reverses makeProjector (local metres → lng/lat)', async () => {
  const { makeUnprojector } = await import('./geometry.js')
  const b = [124.4, 9.7, 124.5, 9.8]
  const project = makeProjector(b)
  const unproject = makeUnprojector(b)
  const [lng, lat] = unproject(...project(124.4321, 9.7654))
  expect(lng).toBeCloseTo(124.4321, 9)
  expect(lat).toBeCloseTo(9.7654, 9)
})

test('layoutMode: side-by-side only on wide screens; everything else stacks (text on top, model below)', async () => {
  const { layoutMode } = await import('./geometry.js')
  expect(layoutMode(1280, 800)).toBe('side')
  expect(layoutMode(1920, 1080)).toBe('side')
  expect(layoutMode(820, 1180)).toBe('stacked') // portrait tablet
  expect(layoutMode(960, 1080)).toBe('stacked') // half-width laptop window
  expect(layoutMode(375, 812)).toBe('stacked')
  expect(layoutMode(1000, 800)).toBe('side') // exactly 5:4 counts as wide
})
