import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import LayerPanel from './LayerPanel.jsx'

const visibility = { plantations: true, municipality: true, barangays: true, labels: true, satellite: true }

function setPhone(phone) {
  window.matchMedia = vi.fn().mockImplementation((q) => ({
    matches: phone && q.includes('max-width'),
    media: q,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
}

test('on a phone the Layers sheet also explains the variety colours', () => {
  setPhone(true)
  render(<LayerPanel visibility={visibility} onToggle={() => {}} satelliteAvailable />)
  fireEvent.click(screen.getByRole('button', { name: 'Layers' }))
  expect(screen.getByText('Plantation areas by variety (demonstration)')).toBeInTheDocument()
  expect(screen.getByText('Saba (Cardaba)')).toBeInTheDocument()
})
