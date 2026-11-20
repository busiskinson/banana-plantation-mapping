import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import MapSearch from './MapSearch.jsx'
import { loadBoundaries, loadPlantations } from '../../test/fixtures.js'

const data = { barangays: loadBoundaries().barangays, plantations: loadPlantations() }

test('shows a clear message when nothing matches', async () => {
  render(<MapSearch data={data} onSelect={() => {}} />)
  await userEvent.type(screen.getByRole('combobox', { name: /search/i }), 'xyz')
  expect(screen.getByText('No barangay or plantation matches "xyz"')).toBeInTheDocument()
})

test('Enter selects the first result', async () => {
  const onSelect = vi.fn()
  render(<MapSearch data={data} onSelect={onSelect} />)
  await userEvent.type(screen.getByRole('combobox', { name: /search/i }), 'tabajan{Enter}')
  expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ type: 'barangay', label: 'Tabajan (Pob.)' }))
})

test('clicking a result selects it', async () => {
  const onSelect = vi.fn()
  render(<MapSearch data={data} onSelect={onSelect} />)
  await userEvent.type(screen.getByRole('combobox', { name: /search/i }), 'demo-007')
  await userEvent.click(screen.getByRole('option', { name: /DEMO-007/ }))
  expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ type: 'plantation', label: 'DEMO-007' }))
})
