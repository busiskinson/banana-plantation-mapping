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

test('supabase adapter is not set up yet', async () => {
  const adapter = getAdapter('supabase')
  await expect(adapter.getPublicPlantations()).rejects.toThrow('Supabase mode is not set up yet (Plan 2).')
})
