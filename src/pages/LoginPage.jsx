import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, LockKeyhole } from 'lucide-react'
import useAuth from '../auth/useAuth.js'
import { getSupabase } from '../lib/supabase.js'
import { asset } from '../lib/asset.js'
import './LoginPage.css'

export default function LoginPage() {
  const { signIn, status } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const configured = !!getSupabase()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  // Show/hide the typed password. Hidden by default, and hidden again on every sign-in attempt.
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const from = location.state?.from
  const target = from ? `${from.pathname}${from.search ?? ''}${from.hash ?? ''}` : '/portal'

  // Navigate only once the session (and the profile with its role) has loaded. signIn() resolves
  // before that, and leaving early would bounce straight back here from the role guard.
  useEffect(() => {
    if (status === 'signedIn') navigate(target, { replace: true })
  }, [status, target, navigate])

  const onSubmit = async (e) => {
    e.preventDefault()
    setShowPassword(false)
    setBusy(true)
    setError(null)
    const result = await signIn(email.trim(), password)
    setBusy(false)
    if (result.error) setError(result.error)
  }

  return (
    <div className="login">
      {/* The plantation photo behind the glass card (decorative). */}
      <img className="login__bg" src={asset('media/hero-background.webp')} alt="" decoding="async" />
      <div className="login__veil" aria-hidden="true" />
      <form className="login__card" onSubmit={onSubmit} noValidate={false}>
        <LockKeyhole size={24} aria-hidden="true" className="login__icon" />
        <h1>Portal sign in</h1>
        <p className="login__lead">For the Municipal Agriculturist and system administrators.</p>

        {!configured ? (
          <p className="login__notice" role="note">
            The portal needs Supabase settings. See README › Supabase setup.
          </p>
        ) : (
          <>
            <label className="field">
              <span>Email</span>
              <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <div className="field">
              <label htmlFor="login-password">Password</label>
              <div className="password-field">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="password-field__toggle"
                  aria-label="Show password"
                  aria-pressed={showPassword}
                  aria-controls="login-password"
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
            </div>
            {error && (
              <p className="field-error" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="btn btn-primary login__submit" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
            <p className="login__hint">Accounts are created by the system administrator. There is no public sign-up.</p>
          </>
        )}
      </form>
    </div>
  )
}
