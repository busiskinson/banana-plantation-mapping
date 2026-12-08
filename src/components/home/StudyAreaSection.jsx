import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { area } from '@turf/turf'
import { ArrowRight } from 'lucide-react'
import { getBoundaries } from '../../services/map-service.js'
import { getSummaryStats } from '../../services/plantation-service.js'
import DemoDataBadge from '../DemoDataBadge.jsx'
import BoundarySketch from './BoundarySketch.jsx'
import PhotoLayer from './scenery/PhotoLayer.jsx'
import './StudyAreaSection.css'

/**
 * Close-up of the banana plant: real photos of leaves and fruit at different depths, then the study area
 * (Guindulman, its barangays and the boundary outline) in glass. The photos are illustrative, not of Guindulman.
 */
export default function StudyAreaSection() {
  const [boundaries, setBoundaries] = useState(null)
  const [stats, setStats] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let alive = true
    Promise.all([getBoundaries(), getSummaryStats()])
      .then(([b, s]) => alive && (setBoundaries(b), setStats(s)))
      .catch((e) => alive && setError(e.message))
    return () => {
      alive = false
    }
  }, [])

  const barangayCount = boundaries?.barangays.features.length
  const areaKm2 = boundaries ? area(boundaries.municipality.features[0]) / 1e6 : null

  return (
    <section id="plantation" className="section study-area" data-scene="plantation" aria-labelledby="study-area-title">
      <div className="study-area__scene" aria-hidden="true">
        <PhotoLayer name="leaves" className="study-area__leaves" speed="0.4" />
        <div className="study-area__grade" />
      </div>

      {/* Close-up: dark canopy far back, the bunch in the middle, a real cut-out leaf sweeping past in front. */}
      <div className="closeup" data-scene="closeup">
        <div className="closeup__scene" aria-hidden="true">
          <PhotoLayer name="leaves" className="closeup__canopy" speed="0.35" />
          <PhotoLayer name="bunch" className="closeup__bunch" speed="0.65" sizes="(min-width: 900px) 60vw, 100vw" />
          <div className="closeup__grade" />
          <div className="closeup__leafwrap" data-speed="1.35">
            <PhotoLayer name="leaf" className="closeup__leaf" sizes="(min-width: 900px) 34vw, 70vw" />
          </div>
        </div>
        <div className="container closeup__content">
          <div className="closeup__copy glass reveal">
            <span className="eyebrow">Up close</span>
            <p className="closeup__quote">
              Every plantation on the map starts as a field like this — broad leaves, a hanging bunch, rows that run
              to the hills.
            </p>
            <p className="closeup__credit">Illustrative photography (Unsplash), not taken in Guindulman.</p>
          </div>
        </div>
      </div>

      <div className="container study-area__grid">
        <div className="study-area__copy glass reveal">
          <span className="eyebrow">The banana plantations</span>
          <h2 id="study-area-title" className="section__title">
            The Municipality of Guindulman
          </h2>
          <p className="section__lead">
            Guindulman is a coastal municipality in the province of Bohol, Philippines. This
            system maps banana plantation areas within its official municipal and barangay
            boundaries.
          </p>

          <dl className="facts">
            <div className="fact">
              <dt>Barangays</dt>
              <dd>{barangayCount ?? '—'}</dd>
            </div>
            <div className="fact">
              <dt>Land area (from boundary data)</dt>
              <dd>{areaKm2 ? `${areaKm2.toFixed(1)} km²` : '—'}</dd>
            </div>
            <div className="fact">
              <dt>Sample plantation records</dt>
              <dd>{stats?.record_count ?? '—'}</dd>
              <dd className="fact__badge">
                <DemoDataBadge />
              </dd>
            </div>
          </dl>
          <p className="fine-print">
            Boundaries: NAMRIA / PSA via OCHA HDX (CC BY-IGO). Area is computed from the
            simplified boundary polygon and is approximate.
          </p>
          {error && <p className="fine-print" role="alert">Could not load study-area data: {error}</p>}

          <Link to="/map" className="btn btn-ghost">
            Open the map viewer <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <figure className="study-area__figure glass reveal">
          {boundaries ? (
            <BoundarySketch municipality={boundaries.municipality} barangays={boundaries.barangays} />
          ) : (
            <div className="study-area__placeholder" aria-hidden="true" />
          )}
          <figcaption>Official barangay boundaries of Guindulman</figcaption>
        </figure>
      </div>
    </section>
  )
}
