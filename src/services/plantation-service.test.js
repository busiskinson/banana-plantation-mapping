import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test } from 'vitest'
import { getPlantationById, getPublicPlantations, getSummaryStats } from './plantation-service.js'
import { searchMap } from './map-service.js'

const barangays = JSON.parse(
  readFileSync(resolve(__dirname, '../../public/data/boundaries/guindulman_barangays.geojson'), 'utf8'),
)

test('mock mode returns 32 demonstration plantations', async () => {
  const fc = await getPublicPlantations()
  expect(fc.features).toHaveLength(32)
  expect(fc.features.every((f) => f.properties.is_demo)).toBe(true)
})

test('getPlantationById finds a feature or returns null', async () => {
  const fc = await getPublicPlantations()
  const id = fc.features[2].properties.id
  expect((await getPlantationById(id)).properties.plantation_code).toBe('DEMO-003')
  expect(await getPlantationById('nope')).toBeNull()
})

test('summary stats are flagged as demonstration data', async () => {
  expect((await getSummaryStats()).is_demo).toBe(true)
})

describe('searchMap', () => {
  const data = async () => ({ barangays, plantations: await getPublicPlantations() })

  test('ignores case and surrounding spaces, and "poblacion" finds (Pob.) barangays first', async () => {
    const results = searchMap('  POBLACION ', await data())
    expect(results.length).toBeGreaterThan(0)
    expect(results[0].type).toBe('barangay')
    expect(results.map((r) => r.label)).toContain('Tabajan (Pob.)')
  })

  test('finds a plantation by code', async () => {
    const results = searchMap('demo-007', await data())
    expect(results).toHaveLength(1)
    expect(results[0]).toMatchObject({ type: 'plantation', label: 'DEMO-007' })
    expect(results[0].bbox).toHaveLength(4)
  })

  test('returns nothing for no match or a too-short query', async () => {
    expect(searchMap('xyz', await data())).toEqual([])
    expect(searchMap('a', await data())).toEqual([])
  })

  test('returns at most 8 results', async () => {
    expect(searchMap('demo', await data()).length).toBeLessThanOrEqual(8)
  })
})
