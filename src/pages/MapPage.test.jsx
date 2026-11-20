import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import { loadBoundaries } from '../test/fixtures.js'

// Module-load-time calls are recorded here (vi.fn call history is reset between tests).
const workerUrls = vi.hoisted(() => [])

vi.mock('maplibre-gl', () => {
  class FakeMap {
    on() { return this }
    off() { return this }
    once() { return this }
    addControl() { return this }
    remove() {}
    getCanvas() { return { style: {} } }
  }
  class NavigationControl {}
  class ScaleControl {}
  class Popup {
    setLngLat() { return this }
    setDOMContent() { return this }
    addTo() { return this }
    remove() {}
  }
  class Marker {
    setLngLat() { return this }
    addTo() { return this }
    remove() {}
  }
  // maplibre-gl v6 is ESM with named exports only (no default export) — mirror that.
  return { Map: FakeMap, NavigationControl, ScaleControl, Popup, Marker, setWorkerUrl: (url) => workerUrls.push(url) }
})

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
  expect(await screen.findByRole('combobox', { name: /search/i })).toBeInTheDocument()
})

test('points MapLibre at a bundled worker (GeoJSON layers need it; Vite cannot find it otherwise)', async () => {
  expect(workerUrls).toHaveLength(1)
  expect(workerUrls[0]).toMatch(/maplibre-gl-worker/)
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
