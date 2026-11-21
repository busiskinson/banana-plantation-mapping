import { distanceMeters } from './analysis.js'

/**
 * Two-click distance measuring: first click = A, second = B, third starts over at the new point.
 * @param {{ a?: number[], b?: number[] }} state  points are [lng, lat]
 * @param {number[]} lngLat
 */
export function nextMeasure(state, lngLat) {
  if (!state.a || state.b) return { a: lngLat }
  return { a: state.a, b: lngLat }
}

/** @returns {{ meters: number } | null} */
export function measureResult(state) {
  return state.a && state.b ? { meters: distanceMeters(state.a, state.b) } : null
}
