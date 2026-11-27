import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Info, MapPinned } from 'lucide-react'
import { getBoundaries } from '../../services/map-service.js'
import { getPublicPlantations } from '../../services/plantation-service.js'
import { BOUNDARY_ATTRIBUTION } from '../map/mapStyle.js'
import HeroMap from './HeroMap.jsx'
import './HeroSection.css'

/** Homepage hero: title and calls to action beside a glass "product shot" of the real map. */
export default function HeroSection() {
  const [boundaries, setBoundaries] = useState(null)
  const [plantations, setPlantations] = useState(null)
  const [failed, setFailed] = useState(false)
  const [plantationsFailed, setPlantationsFailed] = useState(false)

  useEffect(() => {
    let alive = true
    getBoundaries()
      .then((b) => alive && setBoundaries(b))
      .catch(() => alive && setFailed(true))
    // Approved plantations only (same as the public map). If this fails, the map shows without them.
    getPublicPlantations()
      .then((p) => alive && setPlantations(p))
      .catch(() => alive && setPlantationsFailed(true))
    return () => {
      alive = false
    }
  }, [])

  let visual
  if (failed) {
    visual = (
      <figure className="hero-map glass--strong">
        <img className="hero-map__still" src="/media/guindulman-satellite.jpg" alt="Satellite view of Guindulman (EOxCloudless)" />
      </figure>
    )
  } else if (boundaries && (plantations || plantationsFailed)) {
    // plantations === null after a failure: the map shows without them and the count is unknown.
    visual = <HeroMap boundaries={boundaries} plantations={plantationsFailed ? null : plantations} />
  } else {
    visual = <div className="hero-map hero-map--loading skeleton" aria-hidden="true" />
  }

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="container hero__grid">
        <div className="hero__text">
          <span className="eyebrow">GIS-based mapping · Guindulman, Bohol</span>
          <h1 id="hero-title" className="hero__title">
            Banana Plantation Mapping
          </h1>
          <p className="hero__lead">
            See where banana plantations are in the Municipality of Guindulman — on satellite imagery, within official
            barangay boundaries, and verified before they are published.
          </p>
          <div className="hero__actions">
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

        <div className="hero__visual">
          {visual}
          <p className="hero__credits">
            {BOUNDARY_ATTRIBUTION} · Imagery: EOxCloudless 2024 by EOX IT Services GmbH (contains modified Copernicus
            Sentinel data 2024)
          </p>
        </div>
      </div>
    </section>
  )
}
