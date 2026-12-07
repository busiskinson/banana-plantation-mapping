import { useId, useMemo, useState } from 'react'
import { area, bbox, centroid } from '@turf/turf'
import { Home, Layers, Leaf, Satellite, Sprout } from 'lucide-react'
import { Link } from 'react-router-dom'
import imageMeta from '../../../public/media/guindulman-satellite.json'
import DemoDataBadge from '../DemoDataBadge.jsx'
import { varietyColor, varietyLabel } from '../map/varieties.js'
import { featurePath, makeMercator } from './heroMap.js'
import useMediaQuery from '../../hooks/useMediaQuery.js'
import { asset } from '../../lib/asset.js'

const W = 1024
const H = Math.round((W * imageMeta.height) / imageMeta.width)
const IMAGE = asset('media/guindulman-satellite.jpg')

/**
 * Glass "product shot" of the real map: satellite image clipped to Guindulman, barangay lines,
 * approved plantation areas in their variety colours, live figures and a legend.
 * @param {{ boundaries: { municipality: object, barangays: object }, plantations: object | null }} props
 *   plantations null = could not be loaded (count shown as unknown, not zero)
 */
export default function HeroMap({ boundaries, plantations }) {
  const clip = useId()
  const [hover, setHover] = useState(null)
  // Touch screens cannot hover: tell them the card opens the map instead.
  const touchOnly = useMediaQuery('(hover: none)')
  const features = useMemo(() => plantations?.features ?? [], [plantations])

  const geo = useMemo(() => {
    const project = makeMercator(imageMeta.bounds, W, H)
    const town = boundaries.municipality.features[0]
    const [w, s, e, n] = bbox(town)
    const [x0, y0] = project(w, n)
    const [x1, y1] = project(e, s)
    const pad = (x1 - x0) * 0.04
    return {
      project,
      outline: boundaries.municipality.features.map((f) => featurePath(f, project)).join(''),
      barangays: boundaries.barangays.features.map((f) => ({ name: f.properties.name, d: featurePath(f, project) })),
      viewBox: [x0 - pad, y0 - pad, x1 - x0 + pad * 2, y1 - y0 + pad * 2].map((v) => v.toFixed(1)).join(' '),
      km2: (area(town) / 1e6).toFixed(1),
    }
  }, [boundaries])

  const spots = useMemo(
    () =>
      features.map((f, i) => ({
        id: f.properties.id ?? f.properties.plantation_code ?? i,
        d: featurePath(f, geo.project),
        color: varietyColor(f.properties.variety),
        at: geo.project(...centroid(f).geometry.coordinates),
      })),
    [features, geo],
  )
  const varieties = [...new Set(features.map((f) => varietyLabel(f.properties.variety)))]
  const isDemo = features.some((f) => f.properties.is_demo)

  return (
    <figure className="hero-map glass--strong">
      <div className="hero-map__bar">
        <span className="hero-map__place">
          <Layers size={14} aria-hidden="true" /> Guindulman, Bohol
        </span>
        <span className="chip">
          <Satellite size={12} aria-hidden="true" /> EOxCloudless 2024 · Sentinel-2
        </span>
      </div>

      <Link to="/map" className="hero-map__open" aria-label="Open the interactive map">
        <svg
          className="hero-map__svg"
          viewBox={geo.viewBox}
          role="img"
          aria-label="Map of Guindulman: barangay boundaries and banana plantation areas on satellite imagery"
          onMouseLeave={() => setHover(null)}
        >
          <defs>
            <clipPath id={clip}>
              <path d={geo.outline} />
            </clipPath>
          </defs>
          <image href={IMAGE} width={W} height={H} className="hero-map__context" preserveAspectRatio="none" />
          <image href={IMAGE} width={W} height={H} clipPath={`url(#${clip})`} preserveAspectRatio="none" />
          {geo.barangays.map((b) => (
            <path
              key={b.name}
              d={b.d}
              data-testid="barangay"
              className={`hero-map__barangay ${hover === b.name ? 'is-hover' : ''}`}
              onMouseEnter={() => setHover(b.name)}
            />
          ))}
          <path d={geo.outline} className="hero-map__outline" />
          {spots.map((s) => (
            <g key={s.id} className="hero-map__spot">
              <circle cx={s.at[0]} cy={s.at[1]} r="6" fill={s.color} className="hero-map__halo" />
              <path d={s.d} data-testid="plantation" fill={s.color} stroke={s.color} />
            </g>
          ))}
        </svg>
      </Link>

      <p className="hero-map__hover" data-testid="hover-name" aria-live="polite">
        {hover ?? (touchOnly ? 'Tap the map to open it' : 'Hover a barangay to see its name · click to open the map')}
      </p>

      <div className="hero-map__footer">
        <dl className="hero-map__stats">
          <div>
            <span className="hero-map__icon" aria-hidden="true">
              <Home size={18} />
            </span>
            <dt>Barangays</dt>
            <dd className="mono">{boundaries.barangays.features.length}</dd>
          </div>
          <div>
            <span className="hero-map__icon" aria-hidden="true">
              <Leaf size={18} />
            </span>
            <dt>Land area, km²</dt>
            <dd className="mono">{geo.km2}</dd>
          </div>
          <div>
            <span className="hero-map__icon" aria-hidden="true">
              <Sprout size={18} />
            </span>
            <dt>Plantation areas</dt>
            <dd className="mono">{plantations ? features.length : '—'}</dd>
          </div>
        </dl>
        <div className="hero-map__meta">
          <p className="hero-map__note">Barangays and area calculated from boundary data, not official statistics.</p>
          {isDemo && <DemoDataBadge />}
        </div>
        {varieties.length > 0 && (
          <ul className="hero-map__legend" aria-label="Varieties">
            {varieties.map((v) => (
              <li key={v}>
                <span className="hero-map__swatch" style={{ background: varietyColor(v) }} aria-hidden="true" />
                {v}
              </li>
            ))}
          </ul>
        )}
      </div>
    </figure>
  )
}
