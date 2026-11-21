import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import { loadBoundaries } from '../test/fixtures.js'

vi.mock('../services/map-service.js', async (importOriginal) => ({
  ...(await importOriginal()),
  getBoundaries: async () => loadBoundaries(),
}))

const { default: MapPage } = await import('./MapPage.jsx')

test('map page shows the demonstration banner and data credits', async () => {
  render(
    <MemoryRouter>
      <MapPage />
    </MemoryRouter>,
  )
  expect(screen.getByText(/Sample polygons for demonstration only/)).toBeInTheDocument()
  expect(screen.getByText(/Boundaries: NAMRIA \/ PSA via OCHA HDX \(CC BY-IGO\)/)).toBeInTheDocument()
  expect(screen.getByText(/EOxCloudless https:\/\/cloudless\.eox\.at by EOX IT Services GmbH/)).toBeInTheDocument()
  expect(screen.getByText('Map: Leaflet')).toBeInTheDocument()
  expect(await screen.findByRole('combobox', { name: /search/i })).toBeInTheDocument()
})

test('legend sits in the same left column as search and layers, so they can never overlap', async () => {
  const { container } = render(
    <MemoryRouter>
      <MapPage />
    </MemoryRouter>,
  )
  await screen.findByRole('combobox', { name: /search/i })
  const tools = container.querySelector('.map-page__tools')
  expect(tools.querySelector('[aria-label="Map legend"]')).not.toBeNull()
})
