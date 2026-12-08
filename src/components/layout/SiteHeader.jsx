import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, matchPath, useLocation } from 'react-router-dom'
import { Home, Info, LogIn, Map as MapIcon, Menu, X, MapPinned } from 'lucide-react'
import useAuth from '../../auth/useAuth.js'
import { asset } from '../../lib/asset.js'
import './SiteHeader.css'

const LINKS = [
  { to: '/', label: 'Home', end: true, icon: Home },
  { to: '/map', label: 'Map', icon: MapIcon },
  { to: '/about', label: 'About', icon: Info },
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
  const toggleRef = useRef(null)
  const listRef = useRef(null)
  // Only pages in the menu get the sliding indicator (none on /login, 404, ...).
  const activeIndex = LINKS.findIndex((l) => matchPath({ path: l.to, end: Boolean(l.end) }, pathname))
  const [ind, setInd] = useState({ x: 0, w: 0, animate: false })
  // Slide only from one menu link to another; appear in place on first show (no slide in from the left).
  const prevIndex = useRef(-1)

  useLayoutEffect(() => {
    if (activeIndex < 0) {
      prevIndex.current = -1
      return undefined
    }
    const animate = prevIndex.current >= 0 && prevIndex.current !== activeIndex
    prevIndex.current = activeIndex
    const measure = (slide = false) => {
      const link = listRef.current?.querySelectorAll('.site-header__link')[activeIndex]
      if (link) setInd({ x: link.offsetLeft, w: link.offsetWidth, animate: slide })
    }
    measure(animate)
    const remeasure = () => measure(false)
    document.fonts?.ready.then(remeasure) // widths change once the web font loads
    window.addEventListener('resize', remeasure)
    return () => window.removeEventListener('resize', remeasure)
  }, [activeIndex])

  // Escape closes the open menu and puts focus back on the toggle.
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      setOpenPath(null)
      toggleRef.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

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
          <img src={asset('brand/logo.png')} alt="" width="36" height="36" />
          <span>
            <span className="site-header__title">Banana Plantation Mapping</span>
            <span className="site-header__subtitle">Guindulman, Bohol</span>
          </span>
        </Link>

        <button
          ref={toggleRef}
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
            <ul ref={listRef}>
              {LINKS.map((l) => (
                <li key={l.to}>
                  <NavLink to={l.to} end={l.end} className="site-header__link">
                    <l.icon size={16} aria-hidden="true" />
                    {l.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            {activeIndex >= 0 && (
              <span
                className="site-header__indicator"
                aria-hidden="true"
                data-testid="nav-indicator"
                data-animate={String(ind.animate)}
                style={{ '--ind-x': `${ind.x}px`, '--ind-w': `${ind.w}px` }}
              />
            )}
          </nav>
          {/* Staff (Municipal Agriculturist, admin): sign in from any public page; once signed in, go to the portal. */}
          {status === 'signedIn' ? (
            <Link to="/portal" className="site-header__link site-header__portal">
              Portal
            </Link>
          ) : (
            <Link to="/login" className="btn btn-secondary site-header__signin" title="Staff sign-in">
              <LogIn size={16} aria-hidden="true" />
              <span className="site-header__signin-text">Staff sign-in</span>
            </Link>
          )}
          <Link to="/map" className="btn btn-gold site-header__cta">
            <MapPinned size={16} aria-hidden="true" />
            Explore the Map
          </Link>
        </div>
      </div>
    </header>
  )
}
