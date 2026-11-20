import { expect, test } from 'vitest'
import {
  areaCountText,
  countByBarangay,
  NOT_RECORDED,
  VARIETIES,
  varietyColor,
  varietyColorExpression,
  varietyLabel,
} from './varieties.js'

test('the four banana varieties have fixed colours, in order', () => {
  expect(VARIETIES).toEqual([
    { name: 'Lakatan', color: '#7FA650' },
    { name: 'Saba (Cardaba)', color: '#F08A4B' },
    { name: 'Latundan', color: '#E86FA8' },
    { name: 'Cavendish', color: '#5DADE2' },
  ])
  expect(NOT_RECORDED).toEqual({ name: 'Not recorded', color: '#9AA0A6' })
})

test('a missing or unknown variety is grey and reads "Not recorded"', () => {
  expect(varietyColor('Latundan')).toBe('#E86FA8')
  expect(varietyColor(undefined)).toBe('#9AA0A6')
  expect(varietyColor('Bungulan')).toBe('#9AA0A6')
  expect(varietyLabel('Saba (Cardaba)')).toBe('Saba (Cardaba)')
  expect(varietyLabel(null)).toBe('Not recorded')
  expect(varietyLabel('Bungulan')).toBe('Not recorded')
})

test('map colour expression matches each variety and falls back to grey', () => {
  expect(varietyColorExpression()).toEqual([
    'match',
    ['coalesce', ['get', 'variety'], ''],
    'Lakatan', '#7FA650',
    'Saba (Cardaba)', '#F08A4B',
    'Latundan', '#E86FA8',
    'Cavendish', '#5DADE2',
    '#9AA0A6',
  ])
})

test('count text: none for 0, singular for 1, plural otherwise', () => {
  expect(areaCountText(0)).toBe('')
  expect(areaCountText(undefined)).toBe('')
  expect(areaCountText(1)).toBe('1 plantation area')
  expect(areaCountText(3)).toBe('3 plantation areas')
})

test('countByBarangay counts features per barangay PSGC code', () => {
  const f = (psgc) => ({ properties: { barangay_psgc: psgc } })
  expect(countByBarangay([f('A'), f('B'), f('A')])).toEqual({ A: 2, B: 1 })
  expect(countByBarangay([])).toEqual({})
})
