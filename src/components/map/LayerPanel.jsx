import { useState } from 'react'
import { Grid3x3, Hexagon, Layers, Satellite, Sprout, Type, X } from 'lucide-react'
import useMediaQuery from '../../hooks/useMediaQuery.js'
import MapLegend from './MapLegend.jsx'

const LAYER_OPTIONS = [
  { key: 'plantations', label: 'Sample plantations', icon: Sprout },
  { key: 'municipality', label: 'Municipal boundary', icon: Hexagon },
  { key: 'barangays', label: 'Barangay boundaries', icon: Grid3x3 },
  { key: 'labels', label: 'Barangay names', icon: Type },
  { key: 'satellite', label: 'Satellite imagery', icon: Satellite },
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
      {LAYER_OPTIONS.map(({ key, label, icon: Icon }) => {
        const offline = key === 'satellite' && !satelliteAvailable
        return (
          <label key={key} className="layer-panel__item">
            <Icon size={16} className="layer-panel__icon" aria-hidden="true" />
            <span className="layer-panel__label">{label}</span>
            {offline && <span className="layer-panel__hint">not loading</span>}
            {/* A real checkbox (keyboard, screen readers), styled as a switch. */}
            <input type="checkbox" className="layer-panel__switch" checked={!!visibility[key]} onChange={() => onToggle(key)} />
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
          <MapLegend visibility={visibility} embedded satelliteAvailable={satelliteAvailable} />
        </div>
      )}
    </div>
  )
}
