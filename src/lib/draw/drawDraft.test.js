import { describe, expect, test } from 'vitest'
import { transformTranslate } from '@turf/turf'
import { draftReducer, drawnFile, fieldsToFeatureCollection, suggestBarangay, todayISO } from './drawDraft.js'
import { parseUpload } from '../upload/parse.js'
import { loadBoundaries, loadPlantations } from '../../test/fixtures.js'

const { barangays } = loadBoundaries()
// Real demo plantations sit fully inside their barangays — good known-inside shapes.
const plants = loadPlantations().features
const inLombog = plants.find((f) => f.properties.barangay === 'Lombog').geometry
const inMayuga = plants.find((f) => f.properties.barangay === 'Mayuga').geometry
const atSea = transformTranslate({ type: 'Feature', properties: {}, geometry: inLombog }, 60, 90).geometry

describe('todayISO', () => {
  test('uses the local calendar date', () => {
    expect(todayISO(new Date(2026, 10, 21, 23, 30))).toBe('2026-11-21')
    expect(todayISO(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05')
  })
})

describe('suggestBarangay', () => {
  test('names the barangay that contains the shape, or null at sea', () => {
    expect(suggestBarangay(inLombog, barangays)).toBe('Lombog')
    expect(suggestBarangay(atSea, barangays)).toBeNull()
  })
})

describe('draftReducer', () => {
  const add = (state, id, geometry) => draftReducer(state, { type: 'add', id, geometry, barangays, today: '2026-11-21' })

  test('a new field gets the suggested barangay, today’s date and blank details', () => {
    const s = add({ fields: [] }, 'f1', inLombog)
    expect(s.fields).toEqual([
      { id: 'f1', geometry: inLombog, barangay: 'Lombog', barangayTouched: false, date_collected: '2026-11-21', plantation_code: '', variety: '', remarks: '' },
    ])
  })

  test('a field at sea starts with an empty barangay', () => {
    expect(add({ fields: [] }, 'f1', atSea).fields[0].barangay).toBe('')
  })

  test('reshaping re-suggests the barangay until the user picks one by hand', () => {
    let s = add({ fields: [] }, 'f1', inLombog)
    s = draftReducer(s, { type: 'reshape', id: 'f1', geometry: inMayuga, barangays })
    expect(s.fields[0]).toMatchObject({ barangay: 'Mayuga', geometry: inMayuga })
    s = draftReducer(s, { type: 'update', id: 'f1', patch: { barangay: 'Bato' } })
    expect(s.fields[0]).toMatchObject({ barangay: 'Bato', barangayTouched: true })
    s = draftReducer(s, { type: 'reshape', id: 'f1', geometry: inLombog, barangays })
    expect(s.fields[0]).toMatchObject({ barangay: 'Bato', geometry: inLombog })
  })

  test('update changes details; remove and clear drop fields', () => {
    let s = add(add({ fields: [] }, 'f1', inLombog), 'f2', inMayuga)
    s = draftReducer(s, { type: 'update', id: 'f2', patch: { variety: 'Lakatan', remarks: 'Two hectares' } })
    expect(s.fields[1]).toMatchObject({ variety: 'Lakatan', remarks: 'Two hectares', barangayTouched: false })
    s = draftReducer(s, { type: 'remove', id: 'f1' })
    expect(s.fields.map((f) => f.id)).toEqual(['f2'])
    expect(draftReducer(s, { type: 'clear' }).fields).toEqual([])
  })
})

describe('file helpers', () => {
  const field = (over = {}) => ({
    id: 'f1', geometry: inLombog, barangay: 'Lombog', barangayTouched: false,
    date_collected: '2026-11-21', plantation_code: '', variety: '', remarks: '', ...over,
  })

  test('blank optional details are left out of the file', () => {
    const fc = fieldsToFeatureCollection([field()])
    expect(fc.type).toBe('FeatureCollection')
    expect(Object.keys(fc.features[0].properties)).toEqual(['barangay', 'date_collected'])
    expect(fc.features[0].geometry).toEqual(inLombog)
  })

  test('filled details keep the order plantation_code, barangay, date_collected, variety, remarks', () => {
    const fc = fieldsToFeatureCollection([field({ plantation_code: ' GDM-1 ', variety: 'Lakatan', remarks: 'ok' })])
    expect(fc.features[0].properties).toEqual({
      plantation_code: 'GDM-1', barangay: 'Lombog', date_collected: '2026-11-21', variety: 'Lakatan', remarks: 'ok',
    })
  })

  test('the drawn file is named by date and reads back through the normal upload parser', async () => {
    const file = drawnFile([field(), field({ id: 'f2', geometry: inMayuga, barangay: 'Mayuga' })], '2026-11-21')
    expect(file.name).toBe('drawn-fields-2026-11-21.geojson')
    expect(file.type).toBe('application/geo+json')
    const parsed = await parseUpload(file)
    expect(parsed.format).toBe('geojson')
    expect(parsed.features.map((f) => f.properties.barangay)).toEqual(['Lombog', 'Mayuga'])
  })
})

describe('degenerate shapes (a field emptied while editing)', () => {
  const empty = { type: 'Polygon', coordinates: [[]] }
  test('suggestBarangay returns null instead of throwing', () => {
    expect(suggestBarangay(empty, barangays)).toBeNull()
  })
  test('reshaping a field to an empty polygon is ignored, keeping its last good shape', () => {
    let s = draftReducer({ fields: [] }, { type: 'add', id: 'f1', geometry: inLombog, barangays, today: '2026-11-21' })
    s = draftReducer(s, { type: 'reshape', id: 'f1', geometry: empty, barangays })
    expect(s.fields[0]).toMatchObject({ geometry: inLombog, barangay: 'Lombog' })
  })
})
