import { Outlet, useLocation } from 'react-router-dom'
import SiteHeader from './SiteHeader.jsx'
import SiteFooter from './SiteFooter.jsx'

export default function PublicLayout() {
  const { pathname } = useLocation()
  // Home and About open with a full-bleed photo header: the header floats over it, and the dark
  // cinematic theme wraps the header and footer too.
  const overHero = pathname === '/' || pathname === '/about'
  return (
    <div className={overHero ? 'cinema' : undefined}>
      <a href="#main" className="skip-link">Skip to content</a>
      <SiteHeader overlay={overHero} />
      <main id="main" className={overHero ? undefined : 'page-main'}>
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  )
}
