import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, test, vi } from 'vitest'
import { AuthContext } from '../auth/AuthContext.js'
import PortalLayout from './PortalLayout.jsx'

function renderAs(role) {
  return render(
    <AuthContext.Provider value={{ status: 'signedIn', user: { id: 'u' }, profile: { id: 'u', full_name: 'Ana', role }, signIn: vi.fn(), signOut: vi.fn() }}>
      <MemoryRouter initialEntries={['/portal']}>
        <PortalLayout />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

test('everyone gets the working portal links', () => {
  renderAs('agriculturist')
  for (const name of ['Overview', 'Upload Data', 'Verification', 'My submissions', 'Plantation Records', 'Reports', 'Activity History', 'Account Settings']) {
    expect(screen.getByRole('link', { name })).toBeInTheDocument()
  }
  expect(screen.queryByText(/coming soon/i)).toBeNull()
})

test('the Admin section is shown only to administrators', () => {
  const { unmount } = renderAs('agriculturist')
  expect(screen.queryByRole('link', { name: 'Users' })).toBeNull()
  unmount()
  renderAs('admin')
  expect(screen.getByRole('link', { name: 'Users' })).toHaveAttribute('href', '/portal/admin/users')
  expect(screen.getByRole('link', { name: 'System Settings' })).toHaveAttribute('href', '/portal/admin/settings')
})
