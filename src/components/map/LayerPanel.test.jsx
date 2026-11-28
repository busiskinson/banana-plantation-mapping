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

test('on a phone, tapping a tool that needs the map (Measure distance) closes the Layers sheet', () => {
  setPhone(true)
  const tools = (
    <button type="button" data-closes-sheet>
      Measure distance
    </button>
  )
  render(<LayerPanel visibility={visibility} onToggle={() => {}} satelliteAvailable tools={tools} />)
  fireEvent.click(screen.getByRole('button', { name: 'Layers' }))
  fireEvent.click(screen.getByRole('button', { name: 'Measure distance' }))
  expect(screen.queryByText('Map layers')).toBeNull()
})

test('each layer row has an icon and is still a real checkbox', () => {
  setPhone(false)
  const onToggle = vi.fn()
  render(<LayerPanel visibility={visibility} onToggle={onToggle} satelliteAvailable />)
  const boxes = screen.getAllByRole('checkbox')
  expect(boxes.map((b) => b.closest('label').textContent)).toEqual(['Sample plantations', 'Municipal boundary', 'Barangay boundaries', 'Barangay names', 'Satellite imagery'])
  for (const b of boxes) expect(b.closest('label').querySelector('svg[aria-hidden="true"]')).not.toBeNull()
  const sat = screen.getByRole('checkbox', { name: /Satellite imagery/ })
  sat.focus()
  fireEvent.click(sat)
  expect(onToggle).toHaveBeenCalledWith('satellite')
})
