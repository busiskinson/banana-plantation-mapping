import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import {
  Activity,
  BarChart3,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Table2,
  UploadCloud,
  X,
} from 'lucide-react'
import useAuth from '../auth/useAuth.js'
import './PortalLayout.css'

const NAV = [
  { to: '/portal', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/portal/upload', label: 'Upload Data', icon: UploadCloud },
  { to: '/portal/verification', label: 'Verification', icon: ClipboardCheck },
  { to: '/portal/records', label: 'Plantation Records', icon: Table2 },
]
const COMING_SOON = [
  { label: 'Reports', icon: BarChart3 },
  { label: 'Activity History', icon: Activity },
  { label: 'Settings', icon: Settings },
]
const ROLE_LABEL = { agriculturist: 'Municipal Agriculturist', admin: 'System Administrator' }

export default function PortalLayout() {
  const { profile, user, signOut } = useAuth()
  const [open, setOpen] = useState(false)

  return (
    <div className="portal">
      <header className="portal__topbar">
        <button
          type="button"
          className="icon-btn portal__menu-btn"
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>
        <Link to="/" className="portal__brand">
          <img src="/brand/logo.png" alt="" width="32" height="32" />
          <span>Banana Plantation Mapping · Portal</span>
        </Link>
        <Link to="/map" className="portal__public-link">
          Public map
        </Link>
      </header>

      <aside className={`portal__sidebar ${open ? 'is-open' : ''}`}>
        <nav aria-label="Portal">
          <ul>
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <li key={to}>
                <NavLink to={to} end={end} className="portal__link" onClick={() => setOpen(false)}>
                  <Icon size={18} aria-hidden="true" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
          <p className="portal__section">Coming soon</p>
          <ul>
            {COMING_SOON.map(({ label, icon: Icon }) => (
              <li key={label}>
                <span className="portal__link is-disabled" aria-disabled="true">
                  <Icon size={18} aria-hidden="true" />
                  {label}
                </span>
              </li>
            ))}
          </ul>
        </nav>
        <div className="portal__user">
          <p className="portal__user-name">{profile?.full_name || user?.email}</p>
          <p className="portal__user-role">{ROLE_LABEL[profile?.role] ?? ''}</p>
          <button type="button" className="btn btn-ghost portal__signout" onClick={signOut}>
            <LogOut size={16} aria-hidden="true" /> Sign out
          </button>
        </div>
      </aside>

      <main className="portal__main" id="main">
        <Outlet />
      </main>
    </div>
  )
}
