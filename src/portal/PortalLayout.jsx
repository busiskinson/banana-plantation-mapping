import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { asset } from '../lib/asset.js'
import {
  Activity,
  BarChart3,
  ClipboardCheck,
  FileWarning,
  LayoutDashboard,
  LogOut,
  Menu,
  SlidersHorizontal,
  Table2,
  UploadCloud,
  UserCog,
  Users,
  X,
} from 'lucide-react'
import useAuth from '../auth/useAuth.js'
import PhotoLayer from '../components/home/scenery/PhotoLayer.jsx'
import './PortalLayout.css'

const NAV = [
  { to: '/portal', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/portal/upload', label: 'Upload Data', icon: UploadCloud },
  { to: '/portal/verification', label: 'Verification', icon: ClipboardCheck },
  { to: '/portal/submissions', label: 'My submissions', icon: FileWarning },
  { to: '/portal/records', label: 'Plantation Records', icon: Table2 },
  { to: '/portal/reports', label: 'Reports', icon: BarChart3 },
  { to: '/portal/activity', label: 'Activity History', icon: Activity },
  { to: '/portal/account', label: 'Account Settings', icon: UserCog },
]
const ADMIN_NAV = [
  { to: '/portal/admin/users', label: 'Users', icon: Users },
  { to: '/portal/admin/settings', label: 'System Settings', icon: SlidersHorizontal },
]
const ROLE_LABEL = { agriculturist: 'Municipal Agriculturist', admin: 'System Administrator' }

export default function PortalLayout() {
  const { profile, user, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const menuBtn = useRef(null)
  const sidebar = useRef(null)
  const main = useRef(null)

  // Widening to desktop (sidebar always shown) closes the phone drawer.
  useEffect(() => {
    const mql = window.matchMedia?.('(min-width: 1024px)')
    if (!mql?.addEventListener) return undefined
    const onChange = (e) => e.matches && setOpen(false)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [])

  // Choosing a page in the drawer: close it and move focus to the page content.
  const choose = () => {
    if (!open) return
    setOpen(false)
    main.current?.focus()
  }

  // Phone drawer: Escape closes it and puts focus back on the menu button.
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        menuBtn.current?.focus()
        return
      }
      // Keep Tab inside the open drawer (menu button + drawer links), like a modal.
      if (e.key !== 'Tab') return
      const items = [menuBtn.current, ...(sidebar.current?.querySelectorAll('a[href], button') ?? [])].filter(Boolean)
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return (
    // The staff portal shares the site's dark emerald glass theme.
    <div className="portal cinema">
      {/* Background: a dark-graded plantation photo behind the glass sidebar, bar and cards (fixed, no motion). */}
      <div className="portal__bg" aria-hidden="true">
        <PhotoLayer name="plantation" className="portal__bg-photo" eager />
      </div>
      <header className="portal__topbar">
        <button
          ref={menuBtn}
          type="button"
          className="portal__menu-btn"
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>
        <Link to="/" className="portal__brand">
          <img src={asset('brand/logo.png')} alt="" width="32" height="32" />
          <span>Banana Plantation Mapping · Portal</span>
        </Link>
        <Link to="/map" className="portal__public-link">
          Public map
        </Link>
      </header>

      {open && <div className="portal__backdrop" data-testid="portal-backdrop" aria-hidden="true" onClick={() => setOpen(false)} />}

      {/* data-lenis-prevent: the sidebar scrolls on its own, not through the page's smooth scrolling. */}
      <aside ref={sidebar} className={`portal__sidebar ${open ? 'is-open' : ''}`} data-lenis-prevent>
        <nav aria-label="Portal">
          <ul>
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <li key={to}>
                <NavLink to={to} end={end} className="portal__link" onClick={choose}>
                  <Icon size={18} aria-hidden="true" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
          {profile?.role === 'admin' && (
            <>
              <p className="portal__section">Admin</p>
              <ul>
                {ADMIN_NAV.map(({ to, label, icon: Icon }) => (
                  <li key={to}>
                    <NavLink to={to} className="portal__link" onClick={choose}>
                      <Icon size={18} aria-hidden="true" />
                      {label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </>
          )}
        </nav>
        <div className="portal__user">
          <p className="portal__user-name">{profile?.full_name || user?.email}</p>
          <p className="portal__user-role">{ROLE_LABEL[profile?.role] ?? ''}</p>
          <button type="button" className="btn btn-ghost portal__signout" onClick={signOut}>
            <LogOut size={16} aria-hidden="true" /> Sign out
          </button>
        </div>
      </aside>

      <main className="portal__main" id="main" ref={main} tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  )
}
