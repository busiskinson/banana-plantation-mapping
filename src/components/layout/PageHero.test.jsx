import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import PageHero from './PageHero.jsx'

test('a page header with its title, two parallax photo layers and a scroll cue', () => {
  const { container } = render(
    <PageHero photo="aerial" eyebrow="Live GIS map" title="Guindulman GIS Map Viewer" lead="Lead text" cue={{ href: '#main', label: 'Open the map' }} />,
  )
  expect(screen.getByRole('heading', { level: 1, name: 'Guindulman GIS Map Viewer' })).toBeInTheDocument()
  const scene = container.querySelector('.page-hero__scene')
  expect(scene).toHaveAttribute('aria-hidden', 'true')
  const speeds = [...scene.querySelectorAll('[data-speed]')].map((el) => Number(el.dataset.speed))
  expect(speeds).toHaveLength(2)
  expect(speeds.some((s) => s < 1)).toBe(true)
  expect(speeds.some((s) => s > 1)).toBe(true)
  expect(screen.getByRole('link', { name: /Open the map/ })).toHaveAttribute('href', '#main')
})
