import { afterEach, expect, test, vi } from 'vitest'
import { getDataMode } from '../config/dataSource.js'
import { getAdapter } from './data-source-service.js'

afterEach(() => vi.unstubAllEnvs())

test('defaults to mock mode when VITE_DATA_MODE is unset', () => {
  vi.stubEnv('VITE_DATA_MODE', '')
  expect(getDataMode()).toBe('mock')
})

test('rejects an unknown data mode', () => {
  vi.stubEnv('VITE_DATA_MODE', 'foo')
  expect(() => getDataMode()).toThrow('VITE_DATA_MODE must be "mock" or "supabase"')
})

test('supabase mode returns an adapter with the same interface as mock mode', () => {
  const adapter = getAdapter('supabase')
  for (const fn of ['getBoundaries', 'getPublicPlantations', 'getSummaryStats']) {
    expect(typeof adapter[fn]).toBe('function')
  }
})
