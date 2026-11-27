import { Component, lazy, Suspense, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Info, MapPinned, Pause, Play } from 'lucide-react'
import DemoDataBadge from '../DemoDataBadge.jsx'
import { getBoundaries } from '../../services/map-service.js'
import { getPublicPlantations } from '../../services/plantation-service.js'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'
import { BOUNDARY_ATTRIBUTION } from '../map/mapStyle.js'
import './HeroSection.css'

// Three.js is loaded only after the text is on screen (it is not part of the first bundle).
const Hero3D = lazy(() => import('./hero3d/Hero3D.jsx'))

/** If the 3D code fails to load (e.g. network drop) or crashes, show the still image, not a blank page. */
class Hero3DBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onError()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

/** Homepage hero: full-screen 3D Guindulman behind the title (still image when WebGL is unavailable). */
export default function HeroSection() {
  const [boundaries, setBoundaries] = useState(null)
  const [plantations, setPlantations] = useState(null)
  const [paused, setPaused] = useState(false)
  const [unsupported, setUnsupported] = useState(false)
  const reducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    let alive = true
    getBoundaries()
      .then((b) => alive && setBoundaries(b))
      .catch(() => alive && setUnsupported(true))
    // Approved plantations only (same as the public map). If this fails, the tile still renders.
    getPublicPlantations()
      .then((p) => alive && setPlantations(p))
      .catch(() => alive && setPlantations({ type: 'FeatureCollection', features: [] }))
    return () => {
      alive = false
    }
  }, [])

  const isDemo = plantations?.features.some((f) => f.properties.is_demo) ?? false

  return (
    <section className="hero-3d" aria-labelledby="hero-title">
      <div className="hero-3d__stage">
        {unsupported ? (
          <img className="hero-3d__still" src="/media/guindulman-satellite.jpg" alt="Satellite view of Guindulman (EOxCloudless)" />
        ) : (
          // Start the 3D view once BOTH boundaries and plantations are known, so it is built once.
          boundaries &&
          plantations && (
            <Hero3DBoundary onError={() => setUnsupported(true)}>
              <Suspense fallback={null}>
                <Hero3D
                boundaries={boundaries}
                plantations={plantations}
                paused={paused}
                reducedMotion={reducedMotion}
                onUnsupported={() => setUnsupported(true)}
                />
              </Suspense>
            </Hero3DBoundary>
          )
        )}
      </div>
      <div className="hero-3d__scrim" aria-hidden="true" />

      <div className="container hero-3d__content">
        <span className="eyebrow hero-3d__eyebrow">GIS-based mapping · Guindulman, Bohol</span>
        <h1 id="hero-title" className="hero-3d__title">
          Banana Plantation Mapping
        </h1>
        <p className="hero-3d__lead">
          See where banana plantations are in the Municipality of Guindulman — on satellite imagery, within official
          barangay boundaries, and verified before they are published.
        </p>
        <div className="hero-3d__actions">
          <Link to="/map" className="btn btn-primary">
            <MapPinned size={16} aria-hidden="true" />
            Explore the Map
          </Link>
          <Link to="/about" className="btn btn-secondary">
            <Info size={16} aria-hidden="true" />
            About the System
          </Link>
        </div>
      </div>

      <div className="hero-3d__footer">
        <p className="hero-3d__credits">
          {BOUNDARY_ATTRIBUTION} · Imagery: EOxCloudless 2024 by EOX IT Services GmbH (contains modified Copernicus Sentinel
          data 2024)
        </p>
        {isDemo && <DemoDataBadge />}
        {!reducedMotion && !unsupported && (
          <button
            type="button"
            className="icon-btn hero-3d__pause"
            aria-pressed={paused}
            aria-label={paused ? 'Play rotation' : 'Pause rotation'}
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
          </button>
        )}
      </div>
    </section>
  )
}
