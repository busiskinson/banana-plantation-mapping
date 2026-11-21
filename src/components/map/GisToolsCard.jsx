import { useMemo } from 'react'
import { areaKm2, formatArea, perimeterKm } from '../../lib/gis/analysis.js'

export const CALC_NOTE = 'Calculated from boundary data — not official statistics'

/**
 * GIS tools: a calculated summary of the municipality (coordinates + measuring are added on top).
 * @param {{ municipality: GeoJSON.FeatureCollection | null, barangayCount: number, embedded?: boolean }} props
 */
export default function GisToolsCard({ municipality, barangayCount, embedded = false }) {
  const summary = useMemo(() => {
    const f = municipality?.features?.[0]
    return f ? { name: f.properties.name, area: areaKm2(f), perimeter: perimeterKm(f) } : null
  }, [municipality])
  if (!summary) return null

  return (
    <section className={embedded ? 'gis-tools gis-tools--embedded' : 'map-card gis-tools'} aria-labelledby="gis-tools-title">
      <h2 id="gis-tools-title" className="gis-tools__title">
        GIS tools
      </h2>
      <dl className="gis-tools__list">
        <div>
          <dt>Municipality</dt>
          <dd>{summary.name}</dd>
        </div>
        <div>
          <dt>Area</dt>
          <dd>{formatArea(summary.area)}</dd>
        </div>
        <div>
          <dt>Perimeter</dt>
          <dd>{`${summary.perimeter.toFixed(2)} km`}</dd>
        </div>
        <div>
          <dt>Barangays</dt>
          <dd>{String(barangayCount)}</dd>
        </div>
      </dl>
      <p className="gis-tools__note">{CALC_NOTE}</p>
    </section>
  )
}
