import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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

test('Escape closes the navigation drawer and returns focus to the menu button', async () => {
  const user = userEvent.setup()
  renderAs('agriculturist')
  await user.click(screen.getByRole('button', { name: 'Open navigation' }))
  expect(screen.getByRole('button', { name: 'Close navigation' })).toHaveAttribute('aria-expanded', 'true')
  await user.keyboard('{Escape}')
  const btn = screen.getByRole('button', { name: 'Open navigation' })
  expect(btn).toHaveAttribute('aria-expanded', 'false')
  expect(btn).toHaveFocus()
})

test('clicking the backdrop closes the navigation drawer', async () => {
  const user = userEvent.setup()
  renderAs('agriculturist')
  expect(screen.queryByTestId('portal-backdrop')).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Open navigation' }))
  await user.click(screen.getByTestId('portal-backdrop'))
  expect(screen.getByRole('button', { name: 'Open navigation' })).toHaveAttribute('aria-expanded', 'false')
  expect(screen.queryByTestId('portal-backdrop')).toBeNull()
})
