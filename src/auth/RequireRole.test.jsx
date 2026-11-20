import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { vi } from 'vitest'
import { AuthContext } from './AuthContext.js'
import RequireRole from './RequireRole.jsx'

function LoginProbe() {
  const location = useLocation()
  return <p>login page from {location.state?.from?.pathname}</p>
}

function renderWith(auth, path = '/portal/upload') {
  return render(
    <AuthContext.Provider value={{ signIn: vi.fn(), signOut: vi.fn(), ...auth }}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<LoginProbe />} />
          <Route
            path="/portal/*"
            element={
              <RequireRole roles={['agriculturist', 'admin']}>
                <p>portal content</p>
              </RequireRole>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

test('signed-out visitors are sent to login, remembering where they were going', () => {
  renderWith({ status: 'signedOut', user: null, profile: null })
  expect(screen.getByText('login page from /portal/upload')).toBeInTheDocument()
})

test('a signed-in user without a role sees the waiting message, not the portal', () => {
  renderWith({ status: 'signedIn', user: { id: 'u1' }, profile: { id: 'u1', role: null } })
  expect(screen.getByText('Your account is waiting for an administrator to assign a role.')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument()
  expect(screen.queryByText('portal content')).toBeNull()
})

test('an agriculturist sees the portal', () => {
  renderWith({ status: 'signedIn', user: { id: 'u1' }, profile: { id: 'u1', role: 'agriculturist' } })
  expect(screen.getByText('portal content')).toBeInTheDocument()
})

test('while the session loads, a loading indicator shows', () => {
  renderWith({ status: 'loading', user: null, profile: null })
  expect(screen.getByRole('status')).toHaveTextContent(/checking your session/i)
})

function renderAt(auth, path, roles = ['agriculturist', 'admin']) {
  return render(
    <AuthContext.Provider value={{ signIn: vi.fn(), signOut: vi.fn(), refreshProfile: vi.fn(), ...auth }}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<LoginProbe />} />
          <Route
            path="/portal/account"
            element={
              <RequireRole roles={['agriculturist', 'admin']}>
                <p>account page</p>
              </RequireRole>
            }
          />
          <Route
            path="/portal/*"
            element={
              <RequireRole roles={roles}>
                <p>portal content</p>
              </RequireRole>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

test('a failed profile load shows the error with Retry, not the waiting message', () => {
  const refreshProfile = vi.fn()
  renderAt({ status: 'signedIn', user: { id: 'u1' }, profile: null, profileError: 'Failed to fetch', refreshProfile }, '/portal')
  expect(screen.getByText('We could not load your account: Failed to fetch')).toBeInTheDocument()
  screen.getByRole('button', { name: 'Retry' }).click()
  expect(refreshProfile).toHaveBeenCalled()
  expect(screen.queryByText(/waiting for an administrator/)).toBeNull()
})

test('a user who must change their password is sent to Account Settings first', () => {
  const profile = { id: 'u1', role: 'agriculturist', must_change_password: true }
  renderAt({ status: 'signedIn', user: { id: 'u1' }, profile }, '/portal/upload')
  expect(screen.getByText('account page')).toBeInTheDocument()
})

test('admin-only pages explain themselves to other roles', () => {
  renderAt({ status: 'signedIn', user: { id: 'u1' }, profile: { id: 'u1', role: 'agriculturist' } }, '/portal/admin/users', ['admin'])
  expect(screen.getByText('This page is for administrators.')).toBeInTheDocument()
})

test('a deactivated account gets a clear screen instead of a broken portal', () => {
  renderAt({ status: 'signedIn', user: { id: 'u1' }, profile: { id: 'u1', role: 'admin', active: false } }, '/portal')
  expect(screen.getByText('Your account has been deactivated. Contact an administrator if you need access again.')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument()
  expect(screen.queryByText('portal content')).toBeNull()
})
