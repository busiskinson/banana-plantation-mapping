import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi } from 'vitest'
import { AuthContext } from '../auth/AuthContext.js'

const supabaseState = vi.hoisted(() => ({ configured: true }))
vi.mock('../lib/supabase.js', () => ({
  getSupabase: () => (supabaseState.configured ? {} : null),
}))

const { default: LoginPage } = await import('./LoginPage.jsx')
const { default: RequireRole } = await import('../auth/RequireRole.jsx')
const { useLocation } = await import('react-router-dom')
function LocationProbe() {
  const l = useLocation()
  return <p>{l.pathname + l.search + l.hash}</p>
}

function renderLogin(signIn, from = '/portal/verification') {
  return render(
    <AuthContext.Provider value={{ status: 'signedOut', user: null, profile: null, signIn, signOut: vi.fn() }}>
      <MemoryRouter initialEntries={[{ pathname: '/login', state: { from: { pathname: from } } }]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/portal/verification" element={<p>verification page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

async function fillAndSubmit() {
  await userEvent.type(screen.getByLabelText('Email'), 'agri@example.test')
  await userEvent.type(screen.getByLabelText('Password'), 'not-a-real-password')
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
}

test('explains what is missing when Supabase is not configured', () => {
  supabaseState.configured = false
  renderLogin(vi.fn())
  expect(screen.getByText('The portal needs Supabase settings. See README › Supabase setup.')).toBeInTheDocument()
  supabaseState.configured = true
})

test('submits the email and password to signIn', async () => {
  const signIn = vi.fn().mockResolvedValue({})
  renderLogin(signIn)
  await fillAndSubmit()
  expect(signIn).toHaveBeenCalledWith('agri@example.test', 'not-a-real-password')
})

test('waits for the profile: navigates only once the session reports signed in', async () => {
  // Realistic order: signIn resolves first, the auth state (with role) arrives a moment later.
  const { useState } = await import('react')
  function Harness() {
    const [status, setStatus] = useState('signedOut')
    const signIn = vi.fn(async () => {
      setTimeout(() => setStatus('signedIn'), 30)
      return {}
    })
    return (
      <AuthContext.Provider value={{ status, user: null, profile: status === 'signedIn' ? { role: 'admin' } : null, signIn, signOut: vi.fn() }}>
        <MemoryRouter initialEntries={[{ pathname: '/login', state: { from: { pathname: '/portal/verification' } } }]}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/portal/verification"
              element={
                <RequireRole roles={['agriculturist', 'admin']}>
                  <p>verification page</p>
                </RequireRole>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    )
  }
  render(<Harness />)
  await fillAndSubmit()
  expect(await screen.findByText('verification page')).toBeInTheDocument()
})

test('an already signed-in visitor to /login goes straight on', async () => {
  render(
    <AuthContext.Provider value={{ status: 'signedIn', user: { id: 'u' }, profile: { role: 'admin' }, signIn: vi.fn(), signOut: vi.fn() }}>
      <MemoryRouter initialEntries={[{ pathname: '/login', state: { from: { pathname: '/portal/verification' } } }]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/portal/verification" element={<p>verification page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
  expect(await screen.findByText('verification page')).toBeInTheDocument()
})

test('shows the sign-in error under the form', async () => {
  renderLogin(vi.fn().mockResolvedValue({ error: 'Invalid login credentials' }))
  await fillAndSubmit()
  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid login credentials')
})

test('the return trip keeps the query string and anchor', async () => {
  render(
    <AuthContext.Provider value={{ status: 'signedIn', user: { id: 'u' }, profile: { role: 'admin' }, signIn: vi.fn(), signOut: vi.fn() }}>
      <MemoryRouter initialEntries={[{ pathname: '/login', state: { from: { pathname: '/portal/records', search: '?status=PENDING', hash: '#top' } } }]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/portal/records" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
  expect(await screen.findByText('/portal/records?status=PENDING#top')).toBeInTheDocument()
})
