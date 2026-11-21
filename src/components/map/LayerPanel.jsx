import { useState } from 'react'
import { Layers, X } from 'lucide-react'
import useMediaQuery from '../../hooks/useMediaQuery.js'
import MapLegend from './MapLegend.jsx'

const LAYER_OPTIONS = [
  { key: 'plantations', label: 'Sample plantations' },
  { key: 'municipality', label: 'Municipal boundary' },
  { key: 'barangays', label: 'Barangay boundaries' },
  { key: 'labels', label: 'Barangay names' },
  { key: 'satellite', label: 'Satellite imagery' },
]

/**
 * @param {{ visibility: Record<string, boolean>, onToggle: (key: string) => void, satelliteAvailable: boolean, tools?: React.ReactNode }} props
 *   `tools` is shown inside the phone sheet (the desktop page shows it in the left column).
 */
export default function LayerPanel({ visibility, onToggle, satelliteAvailable, tools = null }) {
  const isPhone = useMediaQuery('(max-width: 767px)')
  const [open, setOpen] = useState(false)

  const list = (
    <fieldset className="layer-panel__list">
      <legend className="layer-panel__legend">Map layers</legend>
      {LAYER_OPTIONS.map(({ key, label }) => {
        const offline = key === 'satellite' && !satelliteAvailable
        return (
          <label key={key} className="layer-panel__item">
            <input type="checkbox" checked={!!visibility[key]} onChange={() => onToggle(key)} />
            <span>{label}</span>
            {offline && <span className="layer-panel__hint">not loading</span>}
          </label>
        )
      })}
    </fieldset>
  )

  if (!isPhone) return <div className="map-card layer-panel">{list}</div>

  return (
    <div className="layer-panel layer-panel--phone">
      <button
        type="button"
        className="map-fab"
        aria-expanded={open}
        aria-label={open ? 'Close layers' : 'Layers'}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <X size={18} aria-hidden="true" /> : <Layers size={18} aria-hidden="true" />}
      </button>
      {open && (
        <div
          className="map-card layer-panel__sheet"
          // Tools that need the map itself (e.g. Measure distance) close the sheet so it doesn't cover the map.
          onClickCapture={(e) => {
            if (e.target.closest?.('[data-closes-sheet]')) setOpen(false)
          }}
        >
          {list}
          {tools}
          {/* The floating legend is hidden on phones, so the colour key lives here. */}
          <MapLegend visibility={visibility} embedded />
        </div>
      )}
    </div>
  )
}
