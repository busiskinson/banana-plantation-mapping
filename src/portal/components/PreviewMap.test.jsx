import { render, waitFor } from '@testing-library/react'
import { expect, test } from 'vitest'
import PreviewMap from './PreviewMap.jsx'
import { loadBoundaries } from '../../test/fixtures.js'

const square = (x, y) => ({
  type: 'Feature',
  properties: {},
  geometry: { type: 'Polygon', coordinates: [[[x, y], [x + 0.002, y], [x + 0.002, y + 0.002], [x, y + 0.002], [x, y]]] },
})
const features = { type: 'FeatureCollection', features: [square(124.45, 9.75), square(124.47, 9.76)] }

test('preview shows one Leaflet map labelled for screen readers', () => {
  const { container, getByRole } = render(<PreviewMap boundaries={loadBoundaries()} features={features} label="Preview" />)
  expect(container.querySelectorAll('.leaflet-container')).toHaveLength(1)
  expect(getByRole('img', { name: 'Preview' })).toBeInTheDocument()
})

test('rows with errors are drawn red, the others in the plantation colour', async () => {
  const { container } = render(<PreviewMap boundaries={loadBoundaries()} features={features} errorIndexes={[1]} />)
  await waitFor(() => expect(container.querySelectorAll('path.upload-area')).toHaveLength(2))
  const strokes = [...container.querySelectorAll('path.upload-area')].map((p) => p.getAttribute('stroke'))
  expect(strokes).toEqual(['#f2f1ec', '#e5654f'])
})
