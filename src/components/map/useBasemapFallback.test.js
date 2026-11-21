import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import useBasemapFallback from './useBasemapFallback.js'

/** Stand-in for a Leaflet tile layer: only its event API matters here. */
function fakeTileLayer() {
  const handlers = {}
  return {
    on: (t, fn) => (handlers[t] ??= []).push(fn),
    off: (t, fn) => (handlers[t] = (handlers[t] ?? []).filter((f) => f !== fn)),
    emit: (t, e = {}) => (handlers[t] ?? []).forEach((fn) => fn(e)),
  }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

test('switches to the fallback after 3 tile errors', () => {
  const layer = fakeTileLayer()
  const { result } = renderHook(() => useBasemapFallback(layer, { timeoutMs: 8000 }))
  expect(result.current.satelliteAvailable).toBe(true)
  act(() => {
    for (let i = 0; i < 3; i++) layer.emit('tileerror')
  })
  expect(result.current.satelliteAvailable).toBe(false)
})

test('two errors are not enough', () => {
  const layer = fakeTileLayer()
  const { result } = renderHook(() => useBasemapFallback(layer, { timeoutMs: 8000 }))
  act(() => {
    layer.emit('tileerror')
    layer.emit('tileerror')
  })
  expect(result.current.satelliteAvailable).toBe(true)
})

test('switches to the fallback when no tile loads before the timeout', () => {
  const layer = fakeTileLayer()
  const { result } = renderHook(() => useBasemapFallback(layer, { timeoutMs: 8000 }))
  act(() => vi.advanceTimersByTime(8001))
  expect(result.current.satelliteAvailable).toBe(false)
})

test('recovers when tiles arrive after a slow start', () => {
  const layer = fakeTileLayer()
  const { result } = renderHook(() => useBasemapFallback(layer, { timeoutMs: 8000 }))
  act(() => vi.advanceTimersByTime(8001))
  expect(result.current.satelliteAvailable).toBe(false)
  act(() => layer.emit('tileload'))
  expect(result.current.satelliteAvailable).toBe(true)
})

test('reports offline when tiles start failing after some loaded (cached tiles, then no internet)', () => {
  const layer = fakeTileLayer()
  const { result } = renderHook(() => useBasemapFallback(layer, { timeoutMs: 8000 }))
  act(() => layer.emit('tileload'))
  act(() => {
    for (let i = 0; i < 3; i++) layer.emit('tileerror')
  })
  expect(result.current.satelliteAvailable).toBe(false)
})

test('stays on satellite once a tile has loaded', () => {
  const layer = fakeTileLayer()
  const { result } = renderHook(() => useBasemapFallback(layer, { timeoutMs: 8000 }))
  act(() => layer.emit('tileload'))
  act(() => vi.advanceTimersByTime(9000))
  expect(result.current.satelliteAvailable).toBe(true)
})

test('does nothing without a tile layer', () => {
  const { result } = renderHook(() => useBasemapFallback(null))
  act(() => vi.advanceTimersByTime(9000))
  expect(result.current.satelliteAvailable).toBe(true)
})
