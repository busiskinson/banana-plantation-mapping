import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import { loadBoundaries } from '../test/fixtures.js'

// Simulates a map that cannot start (e.g. the container is unusable): Leaflet's constructor throws.
vi.mock('../components/map/leaflet.js', async (importOriginal) => {
  const L = (await importOriginal()).default
  return {
    default: {
      ...L,
      map: () => {
        throw new Error('Map container not found')
      },
    },
  }
})

vi.mock('../services/map-service.js', async (importOriginal) => ({
  ...(await importOriginal()),
  getBoundaries: async () => loadBoundaries(),
}))

const { default: MapPage } = await import('./MapPage.jsx')

test('a map that cannot start shows a clear message instead of a blank page', async () => {
  render(
    <MemoryRouter>
      <MapPage />
    </MemoryRouter>,
  )
  expect(await screen.findByRole('alert')).toHaveTextContent('The interactive map could not be started.')
  expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument()
})
