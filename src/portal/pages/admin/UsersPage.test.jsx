import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, test, vi } from 'vitest'
import { AuthContext } from '../../../auth/AuthContext.js'

const svc = vi.hoisted(() => ({ calls: [] }))
vi.mock('../../../services/admin-service.js', () => ({
  listUsers: async () => [
    { id: 'me', email: 'admin@x.test', full_name: 'Me Admin', role: 'admin', active: true, must_change_password: false, last_sign_in_at: '2026-11-20T01:00:00Z' },
    { id: 'u2', email: 'ana@x.test', full_name: 'Ana', role: 'agriculturist', active: true, must_change_password: true, last_sign_in_at: null },
  ],
  setUserRole: async (...a) => svc.calls.push(['setUserRole', ...a]),
  setUserActive: async (...a) => svc.calls.push(['setUserActive', ...a]),
  createUser: async () => 'new-1',
}))

const { default: UsersPage } = await import('./UsersPage.jsx')

function renderPage() {
  render(
    <AuthContext.Provider value={{ status: 'signedIn', user: { id: 'me' }, profile: { id: 'me', role: 'admin' }, signIn: vi.fn(), signOut: vi.fn() }}>
      <MemoryRouter>
        <UsersPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

beforeEach(() => {
  svc.calls = []
})

test('lists accounts and marks temporary passwords', async () => {
  renderPage()
  const anaRow = (await screen.findByText('ana@x.test')).closest('tr')
  expect(within(anaRow).getByText('Must change password')).toBeInTheDocument()
  expect(within(anaRow).getByText('Never')).toBeInTheDocument()
})

test("an admin can't change their own access", async () => {
  renderPage()
  const myRow = (await screen.findByText('admin@x.test')).closest('tr')
  expect(within(myRow).getByLabelText('Role for Me Admin')).toBeDisabled()
  expect(within(myRow).getByRole('checkbox', { name: 'Active: Me Admin' })).toBeDisabled()
})

test("changing another user's role and access calls the admin RPCs", async () => {
  renderPage()
  const anaRow = (await screen.findByText('ana@x.test')).closest('tr')
  await userEvent.selectOptions(within(anaRow).getByLabelText('Role for Ana'), 'admin')
  await userEvent.click(within(anaRow).getByRole('checkbox', { name: 'Active: Ana' }))
  expect(svc.calls).toEqual([
    ['setUserRole', 'u2', 'admin'],
    ['setUserActive', 'u2', false],
  ])
})

test('New account opens the create dialog', async () => {
  renderPage()
  await userEvent.click(await screen.findByRole('button', { name: 'New account' }))
  expect(screen.getByRole('dialog', { name: 'New account' })).toBeInTheDocument()
})
