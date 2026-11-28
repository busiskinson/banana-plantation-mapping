import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import MapLegend from './MapLegend.jsx'

const all = { plantations: true, municipality: true, barangays: true }

test('legend lists each banana variety and "Not recorded" when plantations are visible', () => {
  render(<MapLegend visibility={all} />)
  expect(screen.getByText('Plantation areas by variety (demonstration)')).toBeInTheDocument()
  for (const name of ['Lakatan', 'Saba (Cardaba)', 'Latundan', 'Cavendish', 'Not recorded']) {
    expect(screen.getByText(name)).toBeInTheDocument()
  }
})

test('legend hides the varieties when plantations are hidden', () => {
  render(<MapLegend visibility={{ ...all, plantations: false }} />)
  expect(screen.queryByText('Lakatan')).toBeNull()
  expect(screen.getByText('Municipal boundary')).toBeInTheDocument()
})

test('the legend separates imagery, boundaries and plantations', () => {
  const { unmount } = render(<MapLegend visibility={{ ...all, satellite: true }} />)
  expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
    'Imagery',
    'Boundaries',
    'Plantation areas by variety (demonstration)',
  ])
  unmount()
  render(<MapLegend visibility={{ ...all, satellite: false, municipality: false, barangays: false }} />)
  expect(screen.queryByRole('heading', { name: 'Imagery' })).toBeNull()
  expect(screen.queryByRole('heading', { name: 'Boundaries' })).toBeNull()
})

test('when the satellite imagery is not loading, the legend says so', () => {
  render(<MapLegend visibility={{ ...all, satellite: true }} satelliteAvailable={false} />)
  expect(screen.getByText(/EOxCloudless 2024 satellite/)).toHaveTextContent(/not loading/)
})
