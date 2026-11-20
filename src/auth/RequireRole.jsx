import { Navigate, useLocation } from 'react-router-dom'
import { Hourglass } from 'lucide-react'
import useAuth from './useAuth.js'
import './RequireRole.css'

/**
 * Guards portal routes in the UI. (Real enforcement is in the database: RLS + role-checked functions.)
 * @param {{ roles: Array<'agriculturist' | 'admin'>, children: React.ReactNode }} props
 */
export default function RequireRole({ roles, children }) {
  const { status, profile, signOut } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <div className="guard-screen" role="status">
        <span className="map-loading__spinner" aria-hidden="true" />
        <p>Checking your session…</p>
      </div>
    )
  }
  if (status !== 'signedIn') {
    return <Navigate to="/login" state={{ from: location }} replace />
  }
  if (!profile?.role || !roles.includes(profile.role)) {
    return (
      <div className="guard-screen">
        <Hourglass size={28} aria-hidden="true" />
        <h1>Almost there</h1>
        <p>Your account is waiting for an administrator to assign a role.</p>
        <button type="button" className="btn btn-ghost" onClick={signOut}>
          Sign out
        </button>
      </div>
    )
  }
  return children
}
