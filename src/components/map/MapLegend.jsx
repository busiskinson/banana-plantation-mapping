import { NOT_RECORDED, VARIETIES } from './varieties.js'

const BOUNDARIES = [
  { key: 'municipality', label: 'Municipal boundary', swatch: 'legend-swatch--municipality' },
  { key: 'barangays', label: 'Barangay boundary', swatch: 'legend-swatch--barangay' },
]

/**
 * Legend for the visible layers, in three groups — imagery, boundaries, plantation areas — each shown only
 * while its layer is on (text + swatch, never colour alone).
 */
export default function MapLegend({ visibility, embedded = false, satelliteAvailable = true }) {
  const boundaries = BOUNDARIES.filter((i) => visibility[i.key])
  if (boundaries.length === 0 && !visibility.plantations && !visibility.satellite) return null
  return (
    <section className={embedded ? 'map-legend map-legend--embedded' : 'map-card map-legend'} aria-label="Map legend">
      <h2 className="map-legend__title">Legend</h2>
      {visibility.satellite && (
        <>
          <h3 className="map-legend__group">Imagery</h3>
          <ul>
            <li>
              <span className="legend-swatch legend-swatch--imagery" aria-hidden="true" />
              EOxCloudless 2024 satellite{!satelliteAvailable && ' (not loading)'}
            </li>
          </ul>
        </>
      )}
      {boundaries.length > 0 && (
        <>
          <h3 className="map-legend__group">Boundaries</h3>
          <ul>
            {boundaries.map((i) => (
              <li key={i.key}>
                <span className={`legend-swatch legend-swatch--line ${i.swatch}`} aria-hidden="true" />
                {i.label}
              </li>
            ))}
          </ul>
        </>
      )}
      {visibility.plantations && (
        <>
          <h3 className="map-legend__group">Plantation areas by variety (demonstration)</h3>
          <ul className="map-legend__varieties">
            {[...VARIETIES, NOT_RECORDED].map((v) => (
              <li key={v.name}>
                <span className="legend-swatch legend-swatch--variety" style={{ '--swatch': v.color }} aria-hidden="true" />
                {v.name}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
