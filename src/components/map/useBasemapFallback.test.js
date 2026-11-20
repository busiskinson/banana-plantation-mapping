import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import useBasemapFallback from './useBasemapFallback.js'

function fakeMap() {
  const handlers = {}
  return {
    on: (t, fn) => (handlers[t] ??= []).push(fn),
    off: (t, fn) => (handlers[t] = (handlers[t] ?? []).filter((f) => f !== fn)),
    emit: (t, e) => (handlers[t] ?? []).forEach((fn) => fn(e)),
  }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

test('switches to the fallback after 3 satellite tile errors', () => {
  const map = fakeMap()
  const { result } = renderHook(() => useBasemapFallback(map, { timeoutMs: 8000 }))
  expect(result.current.satelliteAvailable).toBe(true)
  act(() => {
    for (let i = 0; i < 3; i++) map.emit('error', { sourceId: 'satellite', error: new Error('net') })
  })
  expect(result.current.satelliteAvailable).toBe(false)
})

test('ignores errors from other sources', () => {
  const map = fakeMap()
  const { result } = renderHook(() => useBasemapFallback(map, { timeoutMs: 8000 }))
  act(() => {
    for (let i = 0; i < 5; i++) map.emit('error', { sourceId: 'plantations' })
  })
  expect(result.current.satelliteAvailable).toBe(true)
})

test('switches to the fallback when no tile loads before the timeout', () => {
  const map = fakeMap()
  const { result } = renderHook(() => useBasemapFallback(map, { timeoutMs: 8000 }))
  act(() => vi.advanceTimersByTime(8001))
  expect(result.current.satelliteAvailable).toBe(false)
})

test('recovers when satellite tiles arrive after a slow start', () => {
  const map = fakeMap()
  const { result } = renderHook(() => useBasemapFallback(map, { timeoutMs: 8000 }))
  act(() => vi.advanceTimersByTime(8001))
  expect(result.current.satelliteAvailable).toBe(false)
  act(() => map.emit('data', { sourceId: 'satellite', tile: {}, dataType: 'source' }))
  expect(result.current.satelliteAvailable).toBe(true)
})

test('reports offline when tiles start failing after some loaded (cached tiles, then no internet)', () => {
  const map = fakeMap()
  const { result } = renderHook(() => useBasemapFallback(map, { timeoutMs: 8000 }))
  act(() => map.emit('data', { sourceId: 'satellite', tile: {}, dataType: 'source' }))
  act(() => {
    for (let i = 0; i < 3; i++) map.emit('error', { sourceId: 'satellite', error: new Error('net') })
  })
  expect(result.current.satelliteAvailable).toBe(false)
})

test('stays on satellite once a tile has loaded', () => {
  const map = fakeMap()
  const { result } = renderHook(() => useBasemapFallback(map, { timeoutMs: 8000 }))
  act(() => map.emit('data', { sourceId: 'satellite', tile: {}, dataType: 'source' }))
  act(() => vi.advanceTimersByTime(9000))
  expect(result.current.satelliteAvailable).toBe(true)
})
