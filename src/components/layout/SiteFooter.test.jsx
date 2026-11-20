import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, test } from 'vitest'
import SiteFooter from './SiteFooter.jsx'

test('footer has a Staff sign-in link to the login page', () => {
  render(
    <MemoryRouter>
      <SiteFooter />
    </MemoryRouter>,
  )
  expect(screen.getByRole('link', { name: 'Staff sign-in' })).toHaveAttribute('href', '/login')
})
