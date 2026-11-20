const ITEMS = [
  { key: 'plantations', label: 'Sample plantation (demonstration)', swatch: 'legend-swatch--plantation' },
  { key: 'municipality', label: 'Municipal boundary', swatch: 'legend-swatch--municipality' },
  { key: 'barangays', label: 'Barangay boundary', swatch: 'legend-swatch--barangay' },
]

/** Legend for the currently visible vector layers (text + swatch, never color alone). */
export default function MapLegend({ visibility }) {
  const items = ITEMS.filter((i) => visibility[i.key])
  if (items.length === 0) return null
  return (
    <section className="map-card map-legend" aria-label="Map legend">
      <h2 className="map-legend__title">Legend</h2>
      <ul>
        {items.map((i) => (
          <li key={i.key}>
            <span className={`legend-swatch ${i.swatch}`} aria-hidden="true" />
            {i.label}
          </li>
        ))}
      </ul>
    </section>
  )
}
