import { expect, test } from 'vitest'
import { createSupabaseAdapter } from './adapters/supabase-adapter.js'
import { fakeSupabase } from '../test/fakeSupabase.js'

const row = (over = {}) => ({
  id: 'p1',
  plantation_code: 'MAO-001',
  barangay: 'Bato',
  barangay_psgc: 'PH0701223002',
  area_ha: 1.25,
  date_collected: '2026-03-01',
  status: 'APPROVED',
  is_demo: false,
  source: 'MAO field survey',
  geojson: { type: 'MultiPolygon', coordinates: [[[[124.48, 9.77], [124.481, 9.77], [124.481, 9.771], [124.48, 9.77]]]] },
  ...over,
})

test('maps public_plantations rows to GeoJSON features with the same property names as mock data', async () => {
  const client = fakeSupabase({ tables: { public_plantations: { data: [row()] } } })
  const fc = await createSupabaseAdapter(() => client).getPublicPlantations()
  expect(fc.type).toBe('FeatureCollection')
  expect(fc.features[0].geometry.type).toBe('MultiPolygon')
  expect(fc.features[0].properties).toMatchObject({ id: 'p1', plantation_code: 'MAO-001', barangay: 'Bato', area_ha: 1.25, is_demo: false })
  expect(fc.features[0].properties).not.toHaveProperty('geojson')
})

test('summary stats are computed from approved public rows', async () => {
  const client = fakeSupabase({
    tables: {
      public_plantations: {
        data: [row(), row({ id: 'p2', area_ha: 2.5 }), row({ id: 'p3', barangay: 'Casbu', area_ha: 0.25, is_demo: true })],
      },
    },
  })
  const stats = await createSupabaseAdapter(() => client).getSummaryStats()
  expect(stats).toMatchObject({ is_demo: true, total_area_ha: 4, record_count: 3, barangay_count: 2 })
  expect(stats.by_barangay[0]).toEqual({ barangay: 'Bato', area_ha: 3.75, record_count: 2 })
})

test('a database error is surfaced with its message', async () => {
  const client = fakeSupabase({ tables: { public_plantations: { error: { message: 'permission denied' } } } })
  await expect(createSupabaseAdapter(() => client).getPublicPlantations()).rejects.toThrow('permission denied')
})

test('without Supabase settings the adapter explains what is missing', async () => {
  await expect(createSupabaseAdapter(() => null).getPublicPlantations()).rejects.toThrow(
    'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.',
  )
})

test('public plantations are fetched page by page past the 1000-row API cap', async () => {
  const page = (n) => Array.from({ length: n }, (_, i) => row({ id: `p${i}` }))
  const client = fakeSupabase({
    tables: {
      public_plantations: (chain) => {
        const [, from] = chain.find(([m]) => m === 'range')
        return { data: from === 0 ? page(1000) : page(2) }
      },
    },
  })
  const fc = await createSupabaseAdapter(() => client).getPublicPlantations()
  expect(fc.features).toHaveLength(1002)
})
