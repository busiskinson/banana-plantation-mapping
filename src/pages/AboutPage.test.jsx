import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, test, vi } from 'vitest'
import { loadBoundaries } from '../test/fixtures.js'

vi.mock('../services/map-service.js', async (orig) => ({ ...(await orig()), getBoundaries: async () => loadBoundaries() }))

const { default: AboutPage } = await import('./AboutPage.jsx')

const renderAbout = () =>
  render(
    <MemoryRouter>
      <AboutPage />
    </MemoryRouter>,
  )

test('all About sections are present in order', () => {
  renderAbout()
  expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
    'Overview',
    'Study area',
    'Purpose',
    'Who it serves',
    'How the system works',
    'Technology',
    'Satellite imagery',
    'Results and accuracy',
    'Data sources and acknowledgements',
  ])
})

test('the portal is described as working, not planned', () => {
  renderAbout()
  expect(document.body).not.toHaveTextContent(/planned|not yet available/i)
})

test('study-area numbers are calculated from the boundary data and labelled so', async () => {
  renderAbout()
  const n = loadBoundaries().barangays.features.length
  expect(await screen.findByText(new RegExp(`${n} barangays`), {}, { timeout: 5000 })).toBeInTheDocument()
  expect(screen.getByText(/calculated from the official boundary data/i)).toBeInTheDocument()
})

test('no accuracy figures: results say not yet provided', () => {
  renderAbout()
  const results = screen.getByRole('region', { name: 'Results and accuracy' })
  expect(results).toHaveTextContent(/not yet provided/i)
  expect(results).not.toHaveTextContent(/\d+(\.\d+)?\s?%/)
})

test('sources credit NAMRIA / PSA and EOxCloudless with licences', () => {
  renderAbout()
  expect(screen.getByText(/NAMRIA \/ PSA.*CC BY-IGO/)).toBeInTheDocument()
  expect(screen.getAllByText(/EOxCloudless/).length).toBeGreaterThan(0)
  expect(screen.getAllByText(/CC BY-NC-SA 4\.0/).length).toBeGreaterThan(0)
})

test('demonstration data stays labelled with the badge', () => {
  renderAbout()
  expect(screen.getByText('Demonstration data')).toBeInTheDocument()
})

test('every About section heading has a decorative icon', () => {
  renderAbout()
  for (const h of screen.getAllByRole('heading', { level: 2 })) {
    expect(h.querySelector('svg[aria-hidden="true"]'), h.textContent).not.toBeNull()
  }
})
