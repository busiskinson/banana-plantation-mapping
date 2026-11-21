import { expect, test } from 'vitest'
import { measureResult, nextMeasure } from './measure.js'

const A = [124.4, 9.7]
const B = [124.5, 9.7]
const C = [124.45, 9.75]

test('first click sets A, second sets B, third starts again from the new point', () => {
  const s1 = nextMeasure({}, A)
  expect(s1).toEqual({ a: A })
  const s2 = nextMeasure(s1, B)
  expect(s2).toEqual({ a: A, b: B })
  expect(nextMeasure(s2, C)).toEqual({ a: C })
})

test('a result exists only once both points are set', () => {
  expect(measureResult({})).toBeNull()
  expect(measureResult({ a: A })).toBeNull()
  expect(Math.abs(measureResult({ a: A, b: B }).meters - 10970)).toBeLessThan(30)
})
