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

test('after signing in, returns to the page the user was trying to open', async () => {
  const signIn = vi.fn().mockResolvedValue({})
  renderLogin(signIn)
  await fillAndSubmit()
  expect(signIn).toHaveBeenCalledWith('agri@example.test', 'not-a-real-password')
  expect(await screen.findByText('verification page')).toBeInTheDocument()
})

test('shows the sign-in error under the form', async () => {
  renderLogin(vi.fn().mockResolvedValue({ error: 'Invalid login credentials' }))
  await fillAndSubmit()
  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid login credentials')
})
