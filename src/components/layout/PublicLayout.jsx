import { Outlet, useLocation } from 'react-router-dom'
import SiteHeader from './SiteHeader.jsx'
import SiteFooter from './SiteFooter.jsx'

export default function PublicLayout() {
  const { pathname } = useLocation()
  const overHero = pathname === '/'
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <SiteHeader overlay={overHero} />
      <main id="main" className={overHero ? '' : 'page-main'}>
        <Outlet />
      </main>
      <SiteFooter />
    </>
  )
}
