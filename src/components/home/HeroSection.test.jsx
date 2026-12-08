import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, test } from 'vitest'
import HeroSection from './HeroSection.jsx'

const renderHero = () => render(<MemoryRouter><HeroSection /></MemoryRouter>)

test('title, eyebrow and the two calls to action', () => {
  renderHero()
  expect(screen.getByRole('heading', { level: 1, name: 'Banana Plantation Mapping' })).toBeInTheDocument()
  expect(screen.getByText('GIS-based mapping · Guindulman, Bohol')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Explore the Map' })).toHaveAttribute('href', '/map')
  expect(screen.getByRole('link', { name: 'View Statistics' }).getAttribute('href')).toMatch(/#statistics$/)
})

test('the strengths strip names the four strengths', () => {
  renderHero()
  const strip = screen.getByRole('list', { name: 'What the system offers' })
  for (const t of ['Sentinel-2 imagery', 'GIS analysis', 'Verified data', 'Agricultural planning']) {
    expect(within(strip).getByText(t)).toBeInTheDocument()
  }
})

test('the landscape is layered for parallax and hidden from screen readers', () => {
  const { container } = renderHero()
  const scene = container.querySelector('.hero__scene')
  expect(scene).toHaveAttribute('aria-hidden', 'true')
  const speeds = [...scene.querySelectorAll('[data-speed]')].map((el) => Number(el.dataset.speed))
  // Two photo layers: the plantation behind moves slower than the page, the leaves in front faster.
  expect(speeds).toHaveLength(2)
  expect(speeds.some((s) => s < 1)).toBe(true)
  expect(speeds.some((s) => s > 1)).toBe(true)
  expect(container.querySelector('[data-scene="hero"]')).not.toBeNull()
})

test('the scroll cue leads to the plantation section', () => {
  renderHero()
  expect(screen.getByRole('link', { name: /Scroll to explore/ })).toHaveAttribute('href', '#plantation')
})
