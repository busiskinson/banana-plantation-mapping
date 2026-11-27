import { Link } from 'react-router-dom'
import { Compass, Home, MapPinned } from 'lucide-react'
import './NotFoundPage.css'

export default function NotFoundPage() {
  return (
    <div className="container not-found">
      <div className="not-found__card glass--strong">
        <Compass size={32} aria-hidden="true" className="not-found__icon" />
        <p className="not-found__code mono">404</p>
        <h1>Page not found</h1>
        <p>The page you are looking for does not exist.</p>
        <div className="not-found__actions">
          <Link to="/" className="btn btn-primary">
            <Home size={16} aria-hidden="true" /> Back to home
          </Link>
          <Link to="/map" className="btn btn-secondary">
            <MapPinned size={16} aria-hidden="true" /> Open the map
          </Link>
        </div>
      </div>
    </div>
  )
}
