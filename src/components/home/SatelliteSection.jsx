import { useEffect, useState } from 'react'
import { Orbit, Satellite } from 'lucide-react'
import { getBoundaries } from '../../services/map-service.js'
import { getPublicPlantations } from '../../services/plantation-service.js'
import { BOUNDARY_ATTRIBUTION } from '../map/mapStyle.js'
import HeroMap from './HeroMap.jsx'
import { asset } from '../../lib/asset.js'
import { about } from '../../content/about.js'
import './SatelliteSection.css'

/**
 * From the plantation to orbit: the Sentinel-2 mosaic of Guindulman zooms out behind the copy, and the
 * glass card of the real map (boundaries + approved plantations) floats in front.
 * @param {{ plantations?: Promise<object> }} props a shared request for the approved plantations (HomePage);
 *   when absent, the section loads them itself.
 */
export default function SatelliteSection({ plantations: shared }) {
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
    <section className="satellite" data-scene="satellite" aria-labelledby="satellite-title">
      <div className="satellite__backdrop" aria-hidden="true">
        <div className="satellite__image" data-zoom="1.35" style={{ backgroundImage: `url(${asset('media/guindulman-satellite.jpg')})` }} />
        <div className="satellite__grid" data-speed="0.8" />
        <div className="satellite__veil" />
      </div>

      <div className="container satellite__grid-layout">
        <div className="satellite__copy">
          <span className="eyebrow reveal">
            <Orbit size={14} aria-hidden="true" /> Satellite imagery
          </span>
          <h2 id="satellite-title" className="section__title reveal">
            The same fields, seen from orbit
          </h2>
          <p className="section__lead reveal">{about.imagery.text}</p>
          <ul className="satellite__facts reveal" aria-label="About the imagery">
            <li>
              <Satellite size={16} aria-hidden="true" /> Copernicus Sentinel-2, cloud-free 2024 mosaic
            </li>
            <li>
              <Orbit size={16} aria-hidden="true" /> Clipped to the official Guindulman boundary
            </li>
          </ul>
        </div>

        <div className="satellite__visual reveal">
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
