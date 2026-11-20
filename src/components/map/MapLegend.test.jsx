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
