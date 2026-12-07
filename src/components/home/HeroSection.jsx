import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, Leaf, MapPinned, Satellite, ScanSearch, ShieldCheck, Sprout } from 'lucide-react'
import { getBoundaries } from '../../services/map-service.js'
import { getPublicPlantations } from '../../services/plantation-service.js'
import { BOUNDARY_ATTRIBUTION } from '../map/mapStyle.js'
import HeroMap from './HeroMap.jsx'
import { asset } from '../../lib/asset.js'
import './HeroSection.css'

const STRENGTHS = [
  { icon: Satellite, text: 'Satellite imagery' },
  { icon: ScanSearch, text: 'GIS analysis' },
  { icon: ShieldCheck, text: 'Smart visualization' },
  { icon: Sprout, text: 'Support for agricultural planning' },
]

/** Homepage hero (student mockup): title, calls to action and strengths beside a glass card of the real map. */
/**
 * @param {{ plantations?: Promise<object> }} props a shared request for the approved plantations (HomePage);
 *   when absent, the hero loads them itself.
 */
export default function HeroSection({ plantations: shared }) {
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
    ;(shared ?? getPublicPlantations())
      .then((p) => alive && setPlantations(p))
      .catch(() => alive && setPlantationsFailed(true))
    return () => {
      alive = false
    }
  }, [shared])

  let visual
  if (failed) {
    visual = (
      <figure className="hero-map">
        <img className="hero-map__still" src={asset('media/guindulman-satellite.jpg')} alt="Satellite view of Guindulman (EOxCloudless)" />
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
      {/* The student's background (tropical plantation, banana leaves); decorative. */}
      <img className="hero__bg" src={asset('media/hero-background.webp')} alt="" fetchPriority="high" decoding="async" />
      <div className="hero__veil" aria-hidden="true" />

      <div className="container hero__grid">
        <div className="hero__text">
          <span className="hero__eyebrow">
            <Leaf size={16} aria-hidden="true" />
            <span>GIS-based mapping · Guindulman, Bohol</span>
          </span>
          <h1 id="hero-title" className="hero__title">
            <span className="hero__w1">Banana</span> <span className="hero__w2">Plantation</span>{' '}
            <span className="hero__w3">Mapping</span>
          </h1>
          <p className="hero__lead">
            See where banana plantations are in the Municipality of Guindulman — on satellite imagery, within official
            barangay boundaries, and verified before they are published.
          </p>
          <div className="hero__actions">
            <Link to="/map" className="btn btn-primary hero__btn">
              <MapPinned size={18} aria-hidden="true" />
              Explore the Map
            </Link>
            <a href="#statistics" className="btn btn-secondary hero__btn">
              <BarChart3 size={18} aria-hidden="true" />
              View Statistics
            </a>
          </div>
          <ul className="hero__strengths" aria-label="What the system offers">
            {STRENGTHS.map(({ icon: Icon, text }) => (
              <li key={text}>
                <Icon size={20} aria-hidden="true" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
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
