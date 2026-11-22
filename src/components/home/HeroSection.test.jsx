import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, test, vi } from 'vitest'
import { loadBoundaries, loadPlantations } from '../../test/fixtures.js'

const state = vi.hoisted(() => ({ plantations: null, lastProps: null, renders: 0, crash: false, plantationsPromise: null }))

vi.mock('../../services/map-service.js', async (orig) => ({ ...(await orig()), getBoundaries: async () => loadBoundaries() }))
vi.mock('../../services/plantation-service.js', async (orig) => ({ ...(await orig()), getPublicPlantations: () => state.plantationsPromise ?? Promise.resolve(state.plantations) }))
// WebGL can't run in jsdom: a stand-in that records its props and can report "unsupported".
vi.mock('./hero3d/Hero3D.jsx', () => ({
  default: (p) => {
    if (state.crash) throw new Error('Failed to fetch dynamically imported module')
    state.renders += 1
    state.lastProps = p
    return (
      <div data-testid="hero3d" data-paused={String(p.paused)}>
        <button type="button" onClick={() => p.onUnsupported?.()}>mock no webgl</button>
      </div>
    )
  },
}))

const { default: HeroSection } = await import('./HeroSection.jsx')

function setReducedMotion(reduce) {
  window.matchMedia = vi.fn().mockImplementation((q) => ({
    matches: reduce && q.includes('reduce'),
    media: q,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
}

const real = { type: 'FeatureCollection', features: [{ ...loadPlantations().features[0], properties: { ...loadPlantations().features[0].properties, is_demo: false } }] }
const renderHero = () => render(<MemoryRouter><HeroSection /></MemoryRouter>)

beforeEach(() => {
  state.plantations = loadPlantations()
  state.lastProps = null
  state.renders = 0
  state.crash = false
  state.plantationsPromise = null
  setReducedMotion(false)
})

test('title, eyebrow and the two calls to action', async () => {
  renderHero()
  expect(screen.getByRole('heading', { level: 1, name: 'Banana Plantation Mapping' })).toBeInTheDocument()
  expect(screen.getByText('GIS-based mapping · Guindulman, Bohol')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Explore the Map' })).toHaveAttribute('href', '/map')
  expect(screen.getByRole('link', { name: 'About the System' })).toHaveAttribute('href', '/about')
  expect(await screen.findByTestId('hero3d')).toBeInTheDocument()
})

test('credits name the boundary and imagery sources', () => {
  renderHero()
  expect(screen.getByText(/NAMRIA \/ PSA/)).toBeInTheDocument()
  expect(screen.getByText(/EOxCloudless/)).toBeInTheDocument()
})

test('a demo badge shows when the plantations are demonstration data, not otherwise', async () => {
  const { unmount } = renderHero()
  expect(await screen.findByText('Demonstration data')).toBeInTheDocument()
  unmount()
  state.plantations = real
  renderHero()
  await screen.findByTestId('hero3d')
  await waitFor(() => expect(state.lastProps?.plantations).toBe(real))
  expect(screen.queryByText('Demonstration data')).toBeNull()
})

test('Pause / Play rotation toggles and is passed to the 3D view', async () => {
  const user = userEvent.setup()
  renderHero()
  const btn = await screen.findByRole('button', { name: 'Pause rotation' })
  expect(btn).toHaveAttribute('aria-pressed', 'false')
  await user.click(btn)
  expect(screen.getByRole('button', { name: 'Play rotation' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByTestId('hero3d')).toHaveAttribute('data-paused', 'true')
})

test('with reduced motion there is no pause button and the 3D view is told to stay still', async () => {
  setReducedMotion(true)
  renderHero()
  await screen.findByTestId('hero3d')
  expect(screen.queryByRole('button', { name: /rotation/ })).toBeNull()
  expect(state.lastProps.reducedMotion).toBe(true)
})

test('without WebGL a still satellite image shows and the text stays', async () => {
  renderHero()
  const noWebgl = await screen.findByRole('button', { name: 'mock no webgl' })
  await act(async () => noWebgl.click())
  expect(screen.getByRole('img', { name: /Satellite view of Guindulman/ })).toHaveAttribute('src', '/media/guindulman-satellite.jpg')
  expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
  expect(screen.queryByTestId('hero3d')).toBeNull()
})

test('the 3D view starts only once the plantations are known, so it is built once (no reset after load)', async () => {
  let resolve
  state.plantationsPromise = new Promise((r) => (resolve = r))
  renderHero()
  await new Promise((r) => setTimeout(r, 50))
  expect(screen.queryByTestId('hero3d')).toBeNull()
  await act(async () => resolve(loadPlantations()))
  expect(await screen.findByTestId('hero3d')).toBeInTheDocument()
  expect(state.lastProps.plantations.features.length).toBeGreaterThan(0)
})

test('if the 3D code fails to load or crashes, the still image shows instead of a blank page', async () => {
  state.crash = true
  const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
  renderHero()
  expect(await screen.findByRole('img', { name: /Satellite view of Guindulman/ })).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
  spy.mockRestore()
})
