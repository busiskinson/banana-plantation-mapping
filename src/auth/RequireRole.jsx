import { Navigate, useLocation } from 'react-router-dom'
import { AlertTriangle, Hourglass, ShieldAlert } from 'lucide-react'
import useAuth from './useAuth.js'
import './RequireRole.css'

const ACCOUNT_PATH = '/portal/account'

/**
 * Guards portal routes in the UI. (Real enforcement is in the database: RLS + role-checked functions.)
 * @param {{ roles: Array<'agriculturist' | 'admin'>, children: React.ReactNode }} props
 */
export default function RequireRole({ roles, children }) {
  const { status, profile, profileError, refreshProfile, signOut } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <div className="guard-screen cinema" role="status">
        <span className="spinner" aria-hidden="true" />
        <p>Checking your session…</p>
      </div>
    )
  }
  if (status !== 'signedIn') {
    return <Navigate to="/login" state={{ from: location }} replace />
  }
  if (profileError) {
    return (
      <div className="guard-screen cinema" role="alert">
        <AlertTriangle size={28} aria-hidden="true" />
        <h1>Something went wrong</h1>
        <p>We could not load your account: {profileError}</p>
        <div className="guard-screen__actions">
          <button type="button" className="btn btn-primary" onClick={refreshProfile}>
            Retry
          </button>
          <button type="button" className="btn btn-ghost" onClick={signOut}>
            Sign out
          </button>
        </div>
      </div>
    )
  }
  if (profile?.active === false) {
    return (
      <div className="guard-screen cinema">
        <ShieldAlert size={28} aria-hidden="true" />
        <h1>Access turned off</h1>
        <p>Your account has been deactivated. Contact an administrator if you need access again.</p>
        <button type="button" className="btn btn-ghost" onClick={signOut}>
          Sign out
        </button>
      </div>
    )
  }
  if (!profile?.role) {
    return (
      <div className="guard-screen cinema">
        <Hourglass size={28} aria-hidden="true" />
        <h1>Almost there</h1>
        <p>Your account is waiting for an administrator to assign a role.</p>
        <button type="button" className="btn btn-ghost" onClick={signOut}>
          Sign out
        </button>
      </div>
    )
  }
  if (profile.must_change_password && location.pathname !== ACCOUNT_PATH) {
    return <Navigate to={ACCOUNT_PATH} replace />
  }
  if (!roles.includes(profile.role)) {
    return (
      <div className="guard-screen cinema">
        <ShieldAlert size={28} aria-hidden="true" />
        <h1>Administrators only</h1>
        <p>This page is for administrators.</p>
      </div>
    )
  }
  return children
}
