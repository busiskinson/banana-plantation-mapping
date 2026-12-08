import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import SiteHeader from './SiteHeader.jsx'

test('primary navigation links point to each public page', () => {
  render(
    <MemoryRouter>
      <SiteHeader />
    </MemoryRouter>,
  )
  const nav = screen.getByRole('navigation', { name: /main/i })
  const expected = { Home: '/', Map: '/map', About: '/about' }
  for (const [name, href] of Object.entries(expected)) {
    expect(within(nav).getByRole('link', { name })).toHaveAttribute('href', href)
  }
  expect(within(nav).queryByRole('link', { name: 'Research' })).toBeNull()
  expect(screen.getByRole('link', { name: 'Explore the Map' })).toHaveAttribute('href', '/map')
})

const at = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <SiteHeader />
    </MemoryRouter>,
  )

test('the gold indicator shows under the active link', () => {
  at('/about')
  expect(screen.getByTestId('nav-indicator')).toBeInTheDocument()
})

test('no indicator on pages with no nav link (login, 404)', () => {
  at('/login')
  expect(screen.queryByTestId('nav-indicator')).toBeNull()
})

test('Escape closes the mobile menu and returns focus to the toggle', async () => {
  const user = userEvent.setup()
  at('/')
  await user.click(screen.getByRole('button', { name: 'Open menu' }))
  expect(screen.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true')
  await user.keyboard('{Escape}')
  const toggle = screen.getByRole('button', { name: 'Open menu' })
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(toggle).toHaveFocus()
})

test('the indicator appears in place on first show, and slides only between links', async () => {
  const user = userEvent.setup()
  at('/about')
  expect(screen.getByTestId('nav-indicator')).toHaveAttribute('data-animate', 'false')
  await user.click(within(screen.getByRole('navigation', { name: /main/i })).getByRole('link', { name: 'Home' }))
  expect(screen.getByTestId('nav-indicator')).toHaveAttribute('data-animate', 'true')
})

test('the header call to action is the gold button', () => {
  at('/')
  expect(screen.getByRole('link', { name: 'Explore the Map' })).toHaveClass('btn-gold')
})

test('signed-out visitors get a staff sign-in link in the navbar', () => {
  at('/')
  expect(screen.getByRole('link', { name: 'Staff sign-in' })).toHaveAttribute('href', '/login')
  expect(screen.queryByRole('link', { name: 'Portal' })).toBeNull()
})
