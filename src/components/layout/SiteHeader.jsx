import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Menu, X, MapPinned } from 'lucide-react'
import useAuth from '../../auth/useAuth.js'
import './SiteHeader.css'

const LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/research', label: 'Research' },
  { to: '/map', label: 'Map' },
  { to: '/about', label: 'About' },
]

/**
 * @param {{ overlay?: boolean }} props overlay: start transparent (over the hero) until scrolled.
 */
export default function SiteHeader({ overlay = false }) {
  // The menu is "open for a given path", so navigating closes it without an effect.
  const [openPath, setOpenPath] = useState(null)
  const [scrolled, setScrolled] = useState(false)
  const { pathname } = useLocation()
  const open = openPath === pathname
  const { status } = useAuth()

  useEffect(() => {
    if (!overlay) return undefined
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [overlay])

  const solid = !overlay || scrolled || open

  return (
    <header className={`site-header ${solid ? 'site-header--solid' : ''}`}>
      <div className="site-header__inner">
        <Link to="/" className="site-header__brand">
          <img src="/brand/logo.png" alt="" width="36" height="36" />
          <span>
            <span className="site-header__title">Banana Plantation Mapping</span>
            <span className="site-header__subtitle">Guindulman, Bohol</span>
          </span>
        </Link>

        <button
          type="button"
          className="site-header__toggle"
          aria-expanded={open}
          aria-controls="main-nav"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpenPath(open ? null : pathname)}
        >
          {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        </button>

        <div id="main-nav" className={`site-header__menu ${open ? 'is-open' : ''}`}>
          <nav aria-label="Main">
            <ul>
              {LINKS.map((l) => (
                <li key={l.to}>
                  <NavLink to={l.to} end={l.end} className="site-header__link">
                    {l.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          {status === 'signedIn' && (
            <Link to="/portal" className="site-header__link site-header__portal">
              Portal
            </Link>
          )}
          <Link to="/map" className="btn btn-primary site-header__cta">
            <MapPinned size={16} aria-hidden="true" />
            Explore the Map
          </Link>
        </div>
      </div>
    </header>
  )
}
