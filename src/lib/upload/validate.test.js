import { expect, test } from 'vitest'
import { toRpcFeatures, validateFeatures } from './validate.js'
import { loadBoundaries } from '../../test/fixtures.js'

const boundaries = loadBoundaries()
const square = (x, y, d = 0.001) => ({
  type: 'Polygon',
  coordinates: [[[x, y], [x + d, y], [x + d, y + d], [x, y + d], [x, y]]],
})
const feat = (props, geometry = square(124.48, 9.772)) => ({ type: 'Feature', properties: props, geometry })
const ok = { barangay: 'Bato', date_collected: '2026-03-01' }
const run = (features) => validateFeatures(features, boundaries)

test('a correct feature passes and gets a generated plantation code', () => {
  const r = run([feat(ok)])
  expect(r.errorCount).toBe(0)
  expect(r.validCount).toBe(1)
  expect(r.rows[0].warnings).toContain('Plantation code generated: P-001')
})

test('projected (UTM) coordinates are recognised and explained', () => {
  const utm = { type: 'Polygon', coordinates: [[[600000, 1050000], [600100, 1050000], [600100, 1050100], [600000, 1050100], [600000, 1050000]]] }
  expect(run([feat(ok, utm)]).rows[0].errors).toContain(
    "Coordinates don't look like longitude/latitude (EPSG:4326). Re-export from QGIS as EPSG:4326.",
  )
})

test('points are not plantation areas', () => {
  expect(run([feat(ok, { type: 'Point', coordinates: [124.48, 9.772] })]).rows[0].errors).toContain('Geometry must be a polygon (found Point).')
})

test('a missing geometry is reported', () => {
  expect(run([feat(ok, null)]).rows[0].errors).toContain('Geometry could not be read.')
})

test('a self-crossing polygon is invalid', () => {
  const bowtie = { type: 'Polygon', coordinates: [[[124.48, 9.772], [124.481, 9.773], [124.481, 9.772], [124.48, 9.773], [124.48, 9.772]]] }
  expect(run([feat(ok, bowtie)]).rows[0].errors).toContain('Polygon is invalid (e.g. it crosses itself).')
})

test('polygons outside Guindulman are refused', () => {
  expect(run([feat(ok, square(124.6, 9.7))]).rows[0].errors).toContain('Polygon is outside the Guindulman boundary.')
})

test('barangay is required and must be a real Guindulman barangay (case-insensitive, Pob. alias)', () => {
  expect(run([feat({ date_collected: '2026-03-01' })]).rows[0].errors).toContain('Missing "barangay".')
  expect(run([feat({ ...ok, barangay: 'Atlantis' })]).rows[0].errors).toContain('Unknown barangay "Atlantis".')
  const alias = run([feat({ ...ok, barangay: 'tabajan poblacion' }, square(124.489, 9.764))])
  expect(alias.rows[0].errors).toEqual([])
})

test('the polygon must lie in the barangay it names (the database checks this too)', () => {
  expect(run([feat(ok, square(124.43, 9.785))]).rows[0].errors).toContain('Polygon is not in barangay "Bato".')
})

test('date_collected must be YYYY-MM-DD', () => {
  const msg = 'Missing or invalid "date_collected" (use YYYY-MM-DD).'
  expect(run([feat({ barangay: 'Bato' })]).rows[0].errors).toContain(msg)
  expect(run([feat({ barangay: 'Bato', date_collected: '03/01/2026' })]).rows[0].errors).toContain(msg)
})

test('Shapefile-truncated column names (10-character limit) are understood', () => {
  const r = run([feat({ barangay: 'Bato', date_colle: '2026-03-01', plantation: 'S-9' })])
  expect(r.rows[0].errors).toEqual([])
  expect(r.rows[0].code).toBe('S-9')
  const fc = toRpcFeatures(r.rows, boundaries.barangays)
  expect(fc.features[0].properties).toEqual({ plantation_code: 'S-9', barangay_psgc: 'PH0701223002', date_collected: '2026-03-01' })
})

test('a stated area far from the mapped area is a warning, not an error', () => {
  const r = run([feat({ ...ok, area_ha: 50 })])
  expect(r.rows[0].errors).toEqual([])
  expect(r.rows[0].warnings.some((w) => w.startsWith('Stated area 50 ha differs from mapped area'))).toBe(true)
})

test('duplicate plantation codes in one file are errors', () => {
  const r = run([feat({ ...ok, plantation_code: 'A-1' }), feat({ ...ok, plantation_code: 'A-1' }, square(124.482, 9.772))])
  expect(r.rows[1].errors).toContain('Duplicate plantation_code "A-1".')
})

test('a mixed file reports only the bad row, and cannot be converted for upload', () => {
  const r = run([feat(ok), feat(ok, square(124.482, 9.772)), feat(ok, square(124.6, 9.7))])
  expect(r.validCount).toBe(2)
  expect(r.errorCount).toBe(1)
  expect(r.rows[2].index).toBe(2)
  expect(() => toRpcFeatures(r.rows, boundaries.barangays)).toThrow('Fix the errors before submitting.')
})

test('toRpcFeatures maps barangay names to PSGC codes and keeps extra columns', () => {
  const r = run([feat({ ...ok, plantation_code: 'B-7', variety: 'Lakatan' })])
  const fc = toRpcFeatures(r.rows, boundaries.barangays)
  expect(fc.features[0].properties).toEqual({
    plantation_code: 'B-7',
    barangay_psgc: 'PH0701223002',
    date_collected: '2026-03-01',
    variety: 'Lakatan',
  })
})

test('real longitude/latitude outside the Philippines gets its own message', () => {
  expect(run([feat(ok, square(2.35, 48.85))]).rows[0].errors).toContain('Coordinates are outside the Philippines.')
})

test('a file column cannot override the resolved barangay code, and "Remarks" is kept', () => {
  const r = run([feat({ ...ok, plantation_code: 'B-8', barangay_psgc: 'PH9999999999', Remarks: 'checked on site' })])
  const props = toRpcFeatures(r.rows, boundaries.barangays).features[0].properties
  expect(props.barangay_psgc).toBe('PH0701223002')
  expect(props.remarks).toBe('checked on site')
  expect(props).not.toHaveProperty('Remarks')
})

describe('banana variety from uploaded files', () => {
  const rpcVariety = (props) => {
    const r = run([feat({ ...ok, ...props })])
    return toRpcFeatures(r.rows, boundaries.barangays).features[0].properties
  }

  test('any capitalisation of the column name is saved as "variety"', () => {
    for (const key of ['Variety', 'VARIETY', 'variety']) {
      const p = rpcVariety({ [key]: 'Lakatan' })
      expect(p.variety, key).toBe('Lakatan')
      expect(Object.keys(p).filter((k) => k.toLowerCase() === 'variety'), key).toEqual(['variety'])
    }
  })

  test('common spellings are saved as the standard variety name', () => {
    expect(rpcVariety({ variety: 'lakatan' }).variety).toBe('Lakatan')
    expect(rpcVariety({ VARIETY: ' SABA ' }).variety).toBe('Saba (Cardaba)')
    expect(rpcVariety({ variety: 'cardaba' }).variety).toBe('Saba (Cardaba)')
    expect(rpcVariety({ variety: 'saba (cardaba)' }).variety).toBe('Saba (Cardaba)')
    expect(rpcVariety({ variety: 'LATUNDAN' }).variety).toBe('Latundan')
    expect(rpcVariety({ variety: 'cavendish' }).variety).toBe('Cavendish')
  })

  test('an unknown variety is kept as written (the map shows it as "Not recorded"); a blank one is dropped', () => {
    expect(rpcVariety({ variety: 'Bungulan' }).variety).toBe('Bungulan')
    expect(rpcVariety({ variety: '  ' })).not.toHaveProperty('variety')
  })
})
