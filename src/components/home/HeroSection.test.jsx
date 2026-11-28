import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, test, vi } from 'vitest'
import { area } from '@turf/turf'
import { loadBoundaries, loadPlantations } from '../../test/fixtures.js'
import { varietyColor } from '../map/varieties.js'

const state = vi.hoisted(() => ({ plantations: null, boundariesFail: false, plantationsFail: false }))

vi.mock('../../services/map-service.js', async (orig) => ({
  ...(await orig()),
  getBoundaries: async () => {
    if (state.boundariesFail) throw new Error('offline')
    return loadBoundaries()
  },
}))
vi.mock('../../services/plantation-service.js', async (orig) => ({
  ...(await orig()),
  getPublicPlantations: async () => {
    if (state.plantationsFail) throw new Error('offline')
    return state.plantations
  },
}))

const { default: HeroSection } = await import('./HeroSection.jsx')

const real = () => {
  const f = loadPlantations().features[0]
  return { type: 'FeatureCollection', features: [{ ...f, properties: { ...f.properties, is_demo: false } }] }
}
const renderHero = () => render(<MemoryRouter><HeroSection /></MemoryRouter>)
const mapCard = () => screen.findByRole('img', { name: /Map of Guindulman/ })

beforeEach(() => {
  state.plantations = loadPlantations()
  state.boundariesFail = false
  state.plantationsFail = false
})

test('title, eyebrow and the two calls to action', async () => {
  renderHero()
  expect(screen.getByRole('heading', { level: 1, name: 'Banana Plantation Mapping' })).toBeInTheDocument()
  expect(screen.getByText('GIS-based mapping · Guindulman, Bohol')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Explore the Map' })).toHaveAttribute('href', '/map')
  expect(screen.getByRole('link', { name: 'View Statistics' })).toBeInTheDocument()
  await mapCard()
})

test('credits name the boundary and imagery sources', async () => {
  renderHero()
  expect(screen.getByText(/NAMRIA \/ PSA/)).toBeInTheDocument()
  expect(screen.getAllByText(/EOxCloudless/).length).toBeGreaterThan(0)
  await mapCard()
})

test('the map card draws every barangay and every plantation in its variety colour', async () => {
  renderHero()
  await mapCard()
  expect(screen.getAllByTestId('barangay')).toHaveLength(loadBoundaries().barangays.features.length)
  const spots = screen.getAllByTestId('plantation')
  const features = loadPlantations().features
  expect(spots).toHaveLength(features.length)
  spots.forEach((s, i) => expect(s).toHaveAttribute('fill', varietyColor(features[i].properties.variety)))
})

test('figures are calculated from the boundary data and labelled so', async () => {
  renderHero()
  await mapCard()
  const b = loadBoundaries()
  const km2 = (area(b.municipality.features[0]) / 1e6).toFixed(1)
  expect(screen.getByText(`${b.barangays.features.length}`)).toBeInTheDocument()
  expect(screen.getByText(km2)).toBeInTheDocument()
  expect(screen.getByText(`${loadPlantations().features.length}`)).toBeInTheDocument()
  expect(screen.getByText(/calculated from boundary data/i)).toBeInTheDocument()
})

test('the legend names each variety on the map', async () => {
  renderHero()
  await mapCard()
  const legend = screen.getByRole('list', { name: 'Varieties' })
  for (const v of new Set(loadPlantations().features.map((f) => f.properties.variety))) {
    expect(within(legend).getByText(v)).toBeInTheDocument()
  }
})

test('hovering a barangay shows its name in the card', async () => {
  renderHero()
  await mapCard()
  const first = screen.getAllByTestId('barangay')[0]
  fireEvent.mouseEnter(first)
  const name = loadBoundaries().barangays.features[0].properties.name
  expect(screen.getByTestId('hover-name')).toHaveTextContent(name)
})

test('a demo badge shows when the plantations are demonstration data, not otherwise', async () => {
  const { unmount } = renderHero()
  await mapCard()
  expect(screen.getByText('Demonstration data')).toBeInTheDocument()
  unmount()
  state.plantations = real()
  renderHero()
  await mapCard()
  expect(screen.queryByText('Demonstration data')).toBeNull()
})

test('if plantations fail to load, the map still shows the barangays', async () => {
  state.plantationsFail = true
  renderHero()
  await mapCard()
  expect(screen.getAllByTestId('barangay').length).toBeGreaterThan(0)
  expect(screen.queryAllByTestId('plantation')).toHaveLength(0)
  // An unknown count is not zero: no invented figure.
  const stat = screen.getByText('Plantation areas').nextElementSibling
  expect(stat).toHaveTextContent('—')
  expect(screen.queryByText('Demonstration data')).toBeNull()
})

test('if boundaries fail to load, the plain satellite image shows', async () => {
  state.boundariesFail = true
  renderHero()
  expect(await screen.findByRole('img', { name: /Satellite view of Guindulman/ })).toHaveAttribute('src', '/media/guindulman-satellite.jpg')
  expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
})

test('no 3D rotation controls remain', async () => {
  renderHero()
  await mapCard()
  expect(screen.queryByRole('button', { name: /rotation/ })).toBeNull()
})

test('View Statistics jumps to the statistics section', () => {
  renderHero()
  expect(screen.getByRole('link', { name: 'View Statistics' }).getAttribute('href')).toMatch(/#statistics$/)
})

test('the map card opens the interactive map', async () => {
  renderHero()
  await mapCard()
  const link = screen.getByRole('link', { name: 'Open the interactive map' })
  expect(link).toHaveAttribute('href', '/map')
  expect(within(link).getByRole('img', { name: /Map of Guindulman/ })).toBeInTheDocument()
})

test('the feature strip names the four strengths', async () => {
  renderHero()
  const strip = screen.getByRole('list', { name: 'What the system offers' })
  for (const t of ['Satellite imagery', 'GIS analysis', 'Smart visualization', 'Support for agricultural planning']) {
    expect(within(strip).getByText(t)).toBeInTheDocument()
  }
  await mapCard()
})

test('the hero shows the student background image', async () => {
  const { container } = renderHero()
  expect(container.querySelector('img.hero__bg')).toHaveAttribute('src', '/media/hero-background.webp')
  await mapCard()
})

test('the map card hint says hover for names and click to open the map', async () => {
  renderHero()
  await mapCard()
  expect(screen.getByTestId('hover-name')).toHaveTextContent('Hover a barangay to see its name · click to open the map')
})

test('on touch screens the map card hint says tap to open the map', async () => {
  const original = window.matchMedia
  window.matchMedia = (q) => ({ matches: q.includes('hover: none'), media: q, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {} })
  try {
    renderHero()
    await mapCard()
    expect(screen.getByTestId('hover-name')).toHaveTextContent('Tap the map to open it')
  } finally {
    window.matchMedia = original
  }
})
