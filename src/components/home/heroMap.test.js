import { expect, test } from 'vitest'
import { featurePath, makeMercator } from './heroMap.js'

const bounds = [124.365234375, 9.709057068618213, 124.541015625, 9.838979375579338]

test('the image corners map to the SVG corners', () => {
  const p = makeMercator(bounds, 2048, 1536)
  const [x0, y0] = p(bounds[0], bounds[3])
  const [x1, y1] = p(bounds[2], bounds[1])
  expect(x0).toBeCloseTo(0, 6)
  expect(y0).toBeCloseTo(0, 6)
  expect(x1).toBeCloseTo(2048, 6)
  expect(y1).toBeCloseTo(1536, 6)
})

test('longitude is linear: the centre longitude maps to half the width', () => {
  const p = makeMercator(bounds, 1000, 750)
  expect(p((bounds[0] + bounds[2]) / 2, 9.77)[0]).toBeCloseTo(500, 6)
})

test('featurePath draws every ring of a MultiPolygon', () => {
  const sq = (x) => [[[x, 9.72], [x + 0.01, 9.72], [x + 0.01, 9.73], [x, 9.72]]]
  const d = featurePath({ geometry: { type: 'MultiPolygon', coordinates: [sq(124.4), sq(124.45)] } }, makeMercator(bounds, 100, 75))
  expect(d.match(/M/g)).toHaveLength(2)
  expect(d.match(/Z/g)).toHaveLength(2)
})
