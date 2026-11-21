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
