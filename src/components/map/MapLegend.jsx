import { NOT_RECORDED, VARIETIES } from './varieties.js'

const ITEMS = [
  { key: 'municipality', label: 'Municipal boundary', swatch: 'legend-swatch--municipality' },
  { key: 'barangays', label: 'Barangay boundary', swatch: 'legend-swatch--barangay' },
]

/** Legend for the currently visible vector layers (text + swatch, never color alone). */
export default function MapLegend({ visibility, embedded = false }) {
  const items = ITEMS.filter((i) => visibility[i.key])
  if (items.length === 0 && !visibility.plantations) return null
  return (
    <section className={embedded ? 'map-legend map-legend--embedded' : 'map-card map-legend'} aria-label="Map legend">
      <h2 className="map-legend__title">Legend</h2>
      {visibility.plantations && (
        <>
          <p className="map-legend__group">Plantation areas by variety (demonstration)</p>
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
      {items.length > 0 && (
        <ul>
          {items.map((i) => (
            <li key={i.key}>
              <span className={`legend-swatch ${i.swatch}`} aria-hidden="true" />
              {i.label}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
