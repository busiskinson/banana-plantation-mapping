import { useMemo } from 'react'
import { Ruler } from 'lucide-react'
import { areaKm2, formatArea, formatCoord, perimeterKm } from '../../lib/gis/analysis.js'

export const CALC_NOTE = 'Calculated from boundary data — not official statistics'

/**
 * GIS tools: measure-distance toggle, pointer coordinates (desktop) and a calculated summary of the municipality.
 * @param {{
 *   municipality: GeoJSON.FeatureCollection | null,
 *   barangayCount: number,
 *   cursor?: { lat: number, lng: number } | null,
 *   measureMode?: boolean,
 *   onToggleMeasure?: () => void,
 *   embedded?: boolean,
 * }} props
 */
export default function GisToolsCard({ municipality, barangayCount, cursor = null, measureMode = false, onToggleMeasure, embedded = false }) {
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
      <button
        type="button"
        className={`btn ${measureMode ? 'btn-primary' : 'btn-ghost'} gis-tools__measure`}
        aria-pressed={measureMode}
        onClick={onToggleMeasure}
        data-closes-sheet
      >
        <Ruler size={16} aria-hidden="true" />
        Measure distance
      </button>
      {!embedded && (
        <p className="gis-tools__cursor">
          <span>Pointer</span>
          <span className="gis-tools__coord">{cursor ? formatCoord(cursor.lat, cursor.lng) : 'Move the pointer over the map'}</span>
        </p>
      )}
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
