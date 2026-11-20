import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import { loadBoundaries } from '../test/fixtures.js'

// Simulates a browser without WebGL: MapLibre's constructor throws.
vi.mock('maplibre-gl', () => {
  class FakeMap {
    constructor() {
      throw new Error('Failed to initialize WebGL')
    }
  }
  class Noop {}
  return { Map: FakeMap, NavigationControl: Noop, ScaleControl: Noop, Popup: Noop, Marker: Noop, setWorkerUrl: () => {} }
})

vi.mock('../services/map-service.js', async (importOriginal) => ({
  ...(await importOriginal()),
  getBoundaries: async () => loadBoundaries(),
}))

const { default: MapPage } = await import('./MapPage.jsx')

test('a browser that cannot create the map gets a clear message instead of a blank page', async () => {
  render(
    <MemoryRouter>
      <MapPage />
    </MemoryRouter>,
  )
  expect(await screen.findByRole('alert')).toHaveTextContent("This browser can't display the interactive map")
  expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument()
})
