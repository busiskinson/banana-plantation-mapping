import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link } from 'react-router-dom'
import { MemoryRouter } from 'react-router-dom'
import { expect, test, vi } from 'vitest'
import { loadBoundaries } from '../test/fixtures.js'

vi.mock('../services/map-service.js', async (orig) => ({ ...(await orig()), getBoundaries: async () => loadBoundaries() }))
const calls = vi.hoisted(() => ({ plantations: 0 }))
vi.mock('../services/plantation-service.js', async (orig) => {
  const mod = await orig()
  return {
    ...mod,
    getPublicPlantations: (...a) => {
      calls.plantations += 1
      return mod.getPublicPlantations(...a)
    },
  }
})

const { default: HomePage } = await import('./HomePage.jsx')

test('the homepage has the hero, the study area, satellite imagery, the live map, four feature cards, how it works, about and a closing call to action — no video', async () => {
  const { container } = render(<MemoryRouter><HomePage /></MemoryRouter>)
  expect(screen.getByRole('heading', { level: 1, name: 'Banana Plantation Mapping' })).toBeInTheDocument()
  for (const t of ['Sentinel-2 Satellite Imagery', 'Banana Plantation Classification', 'Interactive GIS Mapping', 'Agricultural Planning and Monitoring']) {
    expect(screen.getByRole('heading', { level: 3, name: t })).toBeInTheDocument()
  }
  for (const s of ['Upload', 'Check', 'Review', 'Publish']) {
    expect(screen.getByRole('heading', { level: 3, name: s })).toBeInTheDocument()
  }
  expect(screen.getByRole('heading', { name: 'The Municipality of Guindulman' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'The same fields, seen from orbit' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Explore every barangay, live' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'For agriculturists and MAO personnel' })).toBeInTheDocument()
  expect(screen.getAllByRole('link', { name: /Explore the Map/ }).length).toBeGreaterThanOrEqual(2)
  expect(container.querySelector('video')).toBeNull()
  expect(await screen.findByRole('img', { name: /Map of Guindulman/ })).toBeInTheDocument()
})

test('opening /#statistics scrolls to the statistics section', async () => {
  const spy = vi.fn()
  Element.prototype.scrollIntoView = spy
  const { container } = render(
    <MemoryRouter initialEntries={['/#statistics']}>
      <HomePage />
    </MemoryRouter>,
  )
  await screen.findByRole('img', { name: /Map of Guindulman/ })
  expect(spy).toHaveBeenCalled()
  expect(spy.mock.contexts[0]).toBe(container.querySelector('#statistics'))
})

test('the home page loads the plantation data once for the hero and the statistics', async () => {
  calls.plantations = 0
  render(<MemoryRouter><HomePage /></MemoryRouter>)
  await screen.findByRole('img', { name: /Map of Guindulman/ })
  await screen.findByRole('list', { name: 'By variety' })
  expect(calls.plantations).toBe(1)
})

test('only an initial /#statistics jumps to the section; later hash changes scroll natively', async () => {
  const spy = vi.fn()
  Element.prototype.scrollIntoView = spy
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/']}>
      <Link to="/#statistics">go</Link>
      <HomePage />
    </MemoryRouter>,
  )
  await screen.findByRole('img', { name: /Map of Guindulman/ })
  await user.click(screen.getByRole('link', { name: 'go' }))
  expect(spy).not.toHaveBeenCalled()
})

test('the live GIS map section runs the real interactive map with layers and a link to the full viewer', async () => {
  render(<MemoryRouter><HomePage /></MemoryRouter>)
  expect(await screen.findByRole('region', { name: 'Interactive map of Guindulman' })).toBeInTheDocument()
  expect(screen.getByRole('group', { name: 'Map layers' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Open the full map viewer/ })).toHaveAttribute('href', '/map')
  await screen.findByRole('img', { name: /Map of Guindulman/ })
})
