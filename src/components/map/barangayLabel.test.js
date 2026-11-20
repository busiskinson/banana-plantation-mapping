import { expect, test } from 'vitest'
import { createBarangayLabel } from './barangayLabel.js'

test('label shows the barangay name and its plantation area count', () => {
  const el = createBarangayLabel('Lombog', 4)
  expect(el.className).toBe('barangay-label')
  expect(el.querySelector('.barangay-label__name').textContent).toBe('Lombog')
  expect(el.querySelector('.barangay-label__count').textContent).toBe('4 plantation areas')
})

test('label has no count line when the barangay has no plantation areas', () => {
  const el = createBarangayLabel('Bayong', 0)
  expect(el.textContent).toBe('Bayong')
  expect(el.querySelector('.barangay-label__count')).toBeNull()
})
