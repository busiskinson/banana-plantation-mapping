import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, MousePointerClick, WifiOff } from 'lucide-react'
import MapView from '../map/MapView.jsx'
import MapSearch from '../map/MapSearch.jsx'
import LayerPanel from '../map/LayerPanel.jsx'
import MapLegend from '../map/MapLegend.jsx'
import { BOUNDARY_ATTRIBUTION, SATELLITE_ATTRIBUTION } from '../map/mapStyle.js'
import { getBoundaries } from '../../services/map-service.js'
import { getPublicPlantations } from '../../services/plantation-service.js'
import './GisSection.css'

const DEFAULT_VISIBILITY = { plantations: true, municipality: true, barangays: true, labels: true, satellite: true }

/**
 * The real interactive GIS map (Leaflet, GeoJSON boundaries, approved plantations, satellite tiles),
 * framed in glass with search, layer switches and legend. It starts only when the visitor scrolls near
 * it, so the map tiles never slow the opening of the page. The full viewer stays at /map.
 * @param {{ plantations?: Promise<object> }} props shared request for the approved plantations
 */
export default function GisSection({ plantations: shared }) {
  const frame = useRef(null)
  const [near, setNear] = useState(() => typeof IntersectionObserver === 'undefined')
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [visibility, setVisibility] = useState(DEFAULT_VISIBILITY)
  const [selection, setSelection] = useState(null)
  const [flyTarget, setFlyTarget] = useState(null)
  const [satelliteAvailable, setSatelliteAvailable] = useState(true)

  useEffect(() => {
    if (near || !frame.current) return undefined
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setNear(true)
      },
      { rootMargin: '600px 0px' },
    )
    io.observe(frame.current)
    return () => io.disconnect()
  }, [near])

  useEffect(() => {
    if (!near) return undefined
    let alive = true
    Promise.all([getBoundaries(), shared ?? getPublicPlantations()])
      .then(([b, plantations]) => alive && setData({ ...b, plantations }))
      .catch((e) => alive && setError(`Could not load map data: ${e.message}`))
    return () => {
      alive = false
    }
  }, [near, shared])

  return (
    <section id="gis-map" className="section gis" data-scene="gis" aria-labelledby="gis-title">
      <div className="gis__aurora" data-speed="0.6" aria-hidden="true" />
      <div className="container">
        <div className="gis__head">
          <div>
            <span className="eyebrow reveal">Interactive GIS map</span>
            <h2 id="gis-title" className="section__title reveal">
              Explore every barangay, live
            </h2>
          </div>
          <p className="section__lead reveal">
            The working map, right here: official boundaries from GeoJSON, approved plantation areas coloured by
            variety, and the satellite layer. Search a barangay, switch layers, click anywhere to read its
            coordinates.
          </p>
        </div>

        <div ref={frame} className="gis__frame reveal">
          {near && (
            <MapView
              data={data}
              visibility={visibility}
              selection={selection}
              onSelect={setSelection}
              flyTarget={flyTarget}
              onSatelliteStatus={setSatelliteAvailable}
              onMapError={setError}
              wheelZoomOnClick
            />
          )}

          <div className="gis__tools">
            {data && (
              <MapSearch
                data={data}
                onSelect={(r) => {
                  setSelection({ type: r.type, id: r.id })
                  setFlyTarget({ bbox: r.bbox, key: Date.now() })
                }}
              />
            )}
            <LayerPanel
              visibility={visibility}
              onToggle={(k) => setVisibility((v) => ({ ...v, [k]: !v[k] }))}
              satelliteAvailable={satelliteAvailable}
            />
            <div className="gis__legend">
              <MapLegend visibility={visibility} satelliteAvailable={satelliteAvailable} />
            </div>
          </div>

          <p className="gis__hint">
            <MousePointerClick size={14} aria-hidden="true" /> Click the map to zoom with the mouse wheel
          </p>

          {!satelliteAvailable && visibility.satellite && (
            <p className="map-card gis__offline" role="status">
              <WifiOff size={14} aria-hidden="true" /> Satellite imagery unavailable offline
            </p>
          )}
          {error && (
            <p className="notice notice--error gis__error" role="alert">
              {error}
            </p>
          )}

          <div className="gis__credits">
            <span>{BOUNDARY_ATTRIBUTION}</span>
            {visibility.satellite && <span>Imagery: {SATELLITE_ATTRIBUTION}</span>}
            <span>Map: Leaflet</span>
          </div>
        </div>

        <div className="gis__cta reveal">
          <p>Measuring tools, plantation details and the full-screen viewer are on the map page.</p>
          <Link to="/map" className="btn btn-primary">
            Open the full map viewer <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}
