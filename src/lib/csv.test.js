import { expect, test } from 'vitest'
import { toCSV } from './csv.js'

const cols = [
  { key: 'name', label: 'Name' },
  { key: 'area', label: 'Area (ha)' },
]

test('header row plus one line per row, CRLF line endings', () => {
  expect(toCSV([{ name: 'Bato', area: 1.5 }], cols)).toBe('Name,Area (ha)\r\nBato,1.5\r\n')
})

test('quotes commas, quotes and newlines (RFC 4180)', () => {
  const csv = toCSV([{ name: 'Tabajan, "Pob."\nnote', area: null }], cols)
  expect(csv).toBe('Name,Area (ha)\r\n"Tabajan, ""Pob.""\nnote",\r\n')
})

test('no rows still gives the header', () => {
  expect(toCSV([], cols)).toBe('Name,Area (ha)\r\n')
})
