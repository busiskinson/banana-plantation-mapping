import { expect, test } from 'vitest'
import { popupContent } from './popupContent.js'

test('popup shows the title, subtitle, coordinates and the barangay the point is in', () => {
  const el = popupContent({ title: 'DEMO-001', subtitle: 'Demonstration data · Lombog', lat: 9.765432, lng: 124.487654, barangayName: 'Lombog' })
  expect([...el.children].map((c) => c.textContent)).toEqual([
    'DEMO-001',
    'Demonstration data · Lombog',
    '9.76543° N, 124.48765° E',
    'In Lombog',
  ])
})

test('a point outside every barangay says "Outside Guindulman" and can omit the subtitle', () => {
  const el = popupContent({ title: 'Point', lat: 9.7, lng: 124.6, barangayName: null })
  expect([...el.children].map((c) => c.textContent)).toEqual(['Point', '9.70000° N, 124.60000° E', 'Outside Guindulman'])
})
