import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SiteHeader from './SiteHeader.jsx'

test('primary navigation links point to each public page', () => {
  render(
    <MemoryRouter>
      <SiteHeader />
    </MemoryRouter>,
  )
  const nav = screen.getByRole('navigation', { name: /main/i })
  const expected = { Home: '/', Research: '/research', Map: '/map', About: '/about' }
  for (const [name, href] of Object.entries(expected)) {
    expect(within(nav).getByRole('link', { name })).toHaveAttribute('href', href)
  }
  expect(screen.getByRole('link', { name: 'Explore the Map' })).toHaveAttribute('href', '/map')
})
