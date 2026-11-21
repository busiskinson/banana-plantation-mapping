import { Ruler } from 'lucide-react'
import { formatDistance } from '../../lib/gis/analysis.js'
import { measureResult } from '../../lib/gis/measure.js'

/**
 * On-map readout while measuring (shown on every screen size).
 * @param {{ state: { a?: number[], b?: number[] }, onExit: () => void }} props
 */
export default function MeasureChip({ state, onExit }) {
  const result = measureResult(state)
  let text = 'Click a point to start'
  if (result) text = `Distance: ${formatDistance(result.meters)}`
  else if (state.a) text = 'Click a second point'
  return (
    <div className="map-card measure-chip" role="status">
      <Ruler size={16} aria-hidden="true" />
      <span>{text}</span>
      <button type="button" className="btn btn-ghost measure-chip__exit" onClick={onExit}>
        Exit
      </button>
    </div>
  )
}
