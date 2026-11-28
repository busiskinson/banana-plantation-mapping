import { useEffect, useState } from 'react'
import { BarChart3, MapPin, Sprout } from 'lucide-react'
import { getPublicPlantations } from '../../services/plantation-service.js'
import DemoDataBadge from '../DemoDataBadge.jsx'
import LoadingBlock from '../LoadingBlock.jsx'
import { summarize } from './plantationStats.js'
import './StatisticsSection.css'

const ha = (n) => `${n.toFixed(2)} ha`

/** One breakdown as a list of bars (width ∝ hectares). */
function Bars({ label, rows, icon: Icon, gold = false }) {
  const max = Math.max(...rows.map((r) => r.ha), 0.01)
  return (
    <div className="stats-card glass-card">
      <h3 className="stats-card__title">
        <span className="stats-card__icon" aria-hidden="true">
          <Icon size={18} />
        </span>
        {label}
      </h3>
      <ul className={`stats-bars ${gold ? 'stats-bars--gold' : ''}`} aria-label={label}>
        {rows.map((r) => (
          <li key={r.name} className="stats-bars__row">
            <span className="stats-bars__name">
              {r.color && <span className="stats-bars__swatch" style={{ background: r.color }} aria-hidden="true" />}
              {r.name}
            </span>
            <span className="stats-bars__value mono">
              {ha(r.ha)} · {r.count} {r.count === 1 ? 'area' : 'areas'}
            </span>
            <span className="stats-bars__track" aria-hidden="true">
              <span className="stats-bars__fill" style={{ width: `${(r.ha / max) * 100}%`, ...(r.color ? { background: r.color } : {}) }} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * Plantation statistics from the approved public data (same source as the map): totals and breakdowns
 * by variety and by barangay. Demonstration data is labelled.
 */
export default function StatisticsSection({ plantations: shared }) {
  const [state, setState] = useState({ status: 'loading' })

  useEffect(() => {
    let alive = true
    ;(shared ?? getPublicPlantations())
      .then((fc) => alive && setState({ status: 'ready', stats: summarize(fc?.features ?? []) }))
      .catch((e) => alive && setState({ status: 'error', message: e.message }))
    return () => {
      alive = false
    }
  }, [shared])

  const s = state.stats
  return (
    <section id="statistics" className="section statistics" aria-labelledby="statistics-title">
      <div className="container">
        <span className="eyebrow reveal">Statistics</span>
        <h2 id="statistics-title" className="section__title reveal">
          Plantation statistics
        </h2>
        <p className="section__lead reveal">
          Computed from the plantation areas published on the public map (approved data only).
        </p>

        {state.status === 'loading' && <LoadingBlock rows={3} />}
        {state.status === 'error' && (
          <p className="notice notice--error" role="alert">
            {state.message}
          </p>
        )}
        {state.status === 'ready' && s.total.count === 0 && <p className="stats-empty">No approved plantation data yet.</p>}
        {state.status === 'ready' && s.total.count > 0 && (
          <>
            <div className="stats-totals">
              <p className="stats-total glass-card">
                <span className="stats-total__value mono">{s.total.count}</span>
                <span className="stats-total__label">plantation areas</span>
              </p>
              <p className="stats-total glass-card">
                <span className="stats-total__value mono">{s.total.ha.toFixed(2)}</span>
                <span className="stats-total__label">hectares in total</span>
              </p>
              {s.isDemo && <DemoDataBadge />}
            </div>
            <div className="stats-grid">
              <Bars label="By variety" rows={s.byVariety} icon={Sprout} />
              <Bars label="By barangay" rows={s.byBarangay} icon={MapPin} gold />
            </div>
            {s.missingArea > 0 && (
              <p className="fine-print">
                {s.missingArea === 1
                  ? '1 plantation area has no recorded size and counts as 0 ha.'
                  : `${s.missingArea} plantation areas have no recorded size and count as 0 ha.`}
              </p>
            )}
            <p className="fine-print">
              <BarChart3 size={14} aria-hidden="true" /> Areas are the recorded plantation areas (area_ha) of each
              published dataset; they are not official statistics.
            </p>
          </>
        )}
      </div>
    </section>
  )
}
