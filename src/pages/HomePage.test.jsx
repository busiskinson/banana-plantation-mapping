import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, test, vi } from 'vitest'
import { loadBoundaries } from '../test/fixtures.js'

vi.mock('../services/map-service.js', async (orig) => ({ ...(await orig()), getBoundaries: async () => loadBoundaries() }))

const { default: HomePage } = await import('./HomePage.jsx')

test('the homepage has the hero, four feature cards, the study area, how it works and a closing call to action — no video', async () => {
  const { container } = render(<MemoryRouter><HomePage /></MemoryRouter>)
  expect(screen.getByRole('heading', { level: 1, name: 'Banana Plantation Mapping' })).toBeInTheDocument()
  for (const t of ['Interactive map', 'GIS tools', 'Review workflow', 'Reports']) {
    expect(screen.getByRole('heading', { level: 3, name: t })).toBeInTheDocument()
  }
  for (const s of ['Upload', 'Check', 'Review', 'Publish']) {
    expect(screen.getByRole('heading', { level: 3, name: s })).toBeInTheDocument()
  }
  expect(screen.getByRole('heading', { name: 'The Municipality of Guindulman' })).toBeInTheDocument()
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
