import { Link } from 'react-router-dom'
import './SiteFooter.css'

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div>
          <p className="site-footer__title">Banana Plantation Mapping</p>
          <p className="site-footer__text">
            A GIS-based mapping and visualization system for the Municipality of Guindulman,
            Bohol, Philippines. Thesis prototype.
          </p>
        </div>
        <nav aria-label="Footer">
          <ul>
            <li><Link to="/research">Research</Link></li>
            <li><Link to="/map">Map Viewer</Link></li>
            <li><Link to="/about">About the System</Link></li>
            <li><Link to="/login">Staff sign-in</Link></li>
          </ul>
        </nav>
        <p className="site-footer__credits">
          Boundaries: NAMRIA / PSA via OCHA HDX (CC BY-IGO). Satellite imagery: EOxCloudless by
          EOX IT Services GmbH (contains modified Copernicus Sentinel data 2024).
        </p>
      </div>
    </footer>
  )
}
