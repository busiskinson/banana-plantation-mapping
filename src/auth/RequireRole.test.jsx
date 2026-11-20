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
