import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { area } from '@turf/turf'
import { ArrowRight } from 'lucide-react'
import { getBoundaries } from '../../services/map-service.js'
import { getSummaryStats } from '../../services/plantation-service.js'
import DemoDataBadge from '../DemoDataBadge.jsx'
import BoundarySketch from './BoundarySketch.jsx'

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
    <section className="section study-area" aria-labelledby="study-area-title">
      <div className="container study-area__grid">
        <div className="reveal">
          <span className="eyebrow">Study area</span>
          <h2 id="study-area-title" className="section__title">
            The Municipality of Guindulman
          </h2>
          <p className="section__lead">
            Guindulman is a coastal municipality in the province of Bohol, Philippines. This
            system maps banana plantation areas within its official municipal and barangay
            boundaries.
          </p>

          <dl className="facts">
            <div className="fact glass">
              <dt>Barangays</dt>
              <dd>{barangayCount ?? '—'}</dd>
            </div>
            <div className="fact glass">
              <dt>Land area (from boundary data)</dt>
              <dd>{areaKm2 ? `${areaKm2.toFixed(1)} km²` : '—'}</dd>
            </div>
            <div className="fact glass">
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
