import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, test, vi } from 'vitest'
import { loadPlantations } from '../../test/fixtures.js'

const state = vi.hoisted(() => ({ result: null, fail: false, pending: false }))

vi.mock('../../services/plantation-service.js', async (orig) => ({
  ...(await orig()),
  getPublicPlantations: () => {
    if (state.pending) return new Promise(() => {})
    if (state.fail) return Promise.reject(new Error('Could not load plantation data.'))
    return Promise.resolve(state.result)
  },
}))

const { default: StatisticsSection } = await import('./StatisticsSection.jsx')
const renderIt = () => render(<MemoryRouter><StatisticsSection /></MemoryRouter>)

beforeEach(() => {
  state.result = loadPlantations()
  state.fail = false
  state.pending = false
})

test('shows totals and the varieties from the approved data, with the demo badge', async () => {
  const { container } = renderIt()
  expect(container.querySelector('section#statistics')).not.toBeNull()
  expect(screen.getByRole('heading', { level: 2, name: 'Plantation statistics' })).toBeInTheDocument()
  const list = await screen.findByRole('list', { name: 'By variety' })
  for (const v of new Set(loadPlantations().features.map((f) => f.properties.variety))) {
    expect(within(list).getByText(v)).toBeInTheDocument()
  }
  expect(screen.getByRole('list', { name: 'By barangay' })).toBeInTheDocument()
  expect(screen.getByText('Demonstration data')).toBeInTheDocument()
})

test('says so when there is no approved data', async () => {
  state.result = { type: 'FeatureCollection', features: [] }
  renderIt()
  expect(await screen.findByText('No approved plantation data yet.')).toBeInTheDocument()
})

test('shows an error when the data cannot load', async () => {
  state.fail = true
  renderIt()
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load plantation data.')
})

test('shows a loading placeholder while the data loads', () => {
  state.pending = true
  renderIt()
  expect(screen.getByRole('status')).toHaveTextContent('Loading…')
})

test('says how many areas have no recorded size', async () => {
  const one = loadPlantations().features[0]
  state.result = { type: 'FeatureCollection', features: [one, { ...one, properties: { ...one.properties, area_ha: null } }] }
  renderIt()
  expect(await screen.findByText(/1 plantation area has no recorded size/)).toBeInTheDocument()
})
