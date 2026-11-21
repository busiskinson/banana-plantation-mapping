import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import GisToolsCard from './GisToolsCard.jsx'
import { loadBoundaries } from '../../test/fixtures.js'
import { areaKm2, formatArea, perimeterKm } from '../../lib/gis/analysis.js'

const { municipality } = loadBoundaries()

test('tools card summarises Guindulman with calculated area, perimeter and barangay count', () => {
  render(<GisToolsCard municipality={municipality} barangayCount={19} />)
  expect(screen.getByRole('heading', { name: 'GIS tools' })).toBeInTheDocument()
  expect(screen.getByText('Guindulman')).toBeInTheDocument()
  expect(screen.getByText(formatArea(areaKm2(municipality.features[0])))).toBeInTheDocument()
  expect(screen.getByText(`${perimeterKm(municipality.features[0]).toFixed(2)} km`)).toBeInTheDocument()
  expect(screen.getByText('19')).toBeInTheDocument()
  expect(screen.getByText('Calculated from boundary data — not official statistics')).toBeInTheDocument()
})

test('tools card renders nothing until the boundary is loaded', () => {
  const { container } = render(<GisToolsCard municipality={null} barangayCount={0} />)
  expect(container).toBeEmptyDOMElement()
})

test('shows the pointer coordinates, or a hint when the pointer is off the map', () => {
  const { rerender } = render(<GisToolsCard municipality={municipality} barangayCount={19} cursor={null} />)
  expect(screen.getByText('Move the pointer over the map')).toBeInTheDocument()
  rerender(<GisToolsCard municipality={municipality} barangayCount={19} cursor={{ lat: 9.765432, lng: 124.487654 }} />)
  expect(screen.getByText('9.76543° N, 124.48765° E')).toBeInTheDocument()
})

test('Measure distance is a toggle button', async () => {
  const { fireEvent } = await import('@testing-library/react')
  const onToggle = (await import('vitest')).vi.fn()
  const { rerender } = render(<GisToolsCard municipality={municipality} barangayCount={19} measureMode={false} onToggleMeasure={onToggle} />)
  const btn = screen.getByRole('button', { name: 'Measure distance' })
  expect(btn).toHaveAttribute('aria-pressed', 'false')
  fireEvent.click(btn)
  expect(onToggle).toHaveBeenCalled()
  rerender(<GisToolsCard municipality={municipality} barangayCount={19} measureMode onToggleMeasure={onToggle} />)
  expect(screen.getByRole('button', { name: 'Measure distance' })).toHaveAttribute('aria-pressed', 'true')
})

test('the phone (embedded) card has no pointer readout — phones have no pointer', () => {
  render(<GisToolsCard municipality={municipality} barangayCount={19} embedded />)
  expect(screen.queryByText('Move the pointer over the map')).toBeNull()
})
