import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, test, vi } from 'vitest'
import { AuthContext } from '../../auth/AuthContext.js'

const svc = vi.hoisted(() => ({ calls: [] }))
vi.mock('../../services/portal-service.js', () => ({
  changePassword: async (pw) => svc.calls.push(['changePassword', pw]),
  clearPasswordChangeFlag: async () => svc.calls.push(['clearPasswordChangeFlag']),
  updateMyName: async (name) => svc.calls.push(['updateMyName', name]),
}))

const { default: AccountPage } = await import('./AccountPage.jsx')

function renderPage(profile = { id: 'u', full_name: 'Ana', role: 'agriculturist', must_change_password: false }) {
  const refreshProfile = vi.fn(async () => svc.calls.push(['refreshProfile']))
  render(
    <AuthContext.Provider value={{ status: 'signedIn', user: { id: 'u', email: 'ana@x.test' }, profile, refreshProfile, signIn: vi.fn(), signOut: vi.fn() }}>
      <MemoryRouter>
        <AccountPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

beforeEach(() => {
  svc.calls = []
})

test('a temporary password triggers the change notice', () => {
  renderPage({ id: 'u', full_name: 'Ana', role: 'agriculturist', must_change_password: true })
  expect(screen.getByRole('alert')).toHaveTextContent('Please set a new password before continuing.')
})

test('passwords must match and be at least 8 characters', async () => {
  renderPage()
  await userEvent.type(screen.getByLabelText('New password'), 'short')
  await userEvent.type(screen.getByLabelText('Confirm new password'), 'short')
  await userEvent.click(screen.getByRole('button', { name: 'Change password' }))
  expect(screen.getByText('Password must be at least 8 characters.')).toBeInTheDocument()
  await userEvent.clear(screen.getByLabelText('New password'))
  await userEvent.type(screen.getByLabelText('New password'), 'long-enough-1')
  await userEvent.click(screen.getByRole('button', { name: 'Change password' }))
  expect(screen.getByText('Passwords do not match.')).toBeInTheDocument()
  expect(svc.calls).toEqual([])
})

test('changing the password clears the forced-change flag and refreshes the profile', async () => {
  renderPage({ id: 'u', full_name: 'Ana', role: 'agriculturist', must_change_password: true })
  await userEvent.type(screen.getByLabelText('New password'), 'brand-new-pass')
  await userEvent.type(screen.getByLabelText('Confirm new password'), 'brand-new-pass')
  await userEvent.click(screen.getByRole('button', { name: 'Change password' }))
  expect(await screen.findByText('Password updated.')).toBeInTheDocument()
  expect(svc.calls).toEqual([['changePassword', 'brand-new-pass'], ['clearPasswordChangeFlag'], ['refreshProfile']])
})

test('saving the display name', async () => {
  renderPage()
  const name = screen.getByLabelText('Display name')
  await userEvent.clear(name)
  await userEvent.type(name, 'Ana Cruz')
  await userEvent.click(screen.getByRole('button', { name: 'Save name' }))
  expect(await screen.findByText('Name saved.')).toBeInTheDocument()
  expect(svc.calls).toEqual([['updateMyName', 'Ana Cruz'], ['refreshProfile']])
})
