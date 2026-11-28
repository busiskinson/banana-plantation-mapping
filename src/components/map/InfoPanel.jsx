import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import DemoDataBadge from '../DemoDataBadge.jsx'
import useMediaQuery from '../../hooks/useMediaQuery.js'
import { varietyColor, varietyLabel } from './varieties.js'
import { formatArea, formatDistance, formatHa } from '../../lib/gis/analysis.js'
import { CALC_NOTE } from './GisToolsCard.jsx'

const PARTLY_OUTSIDE_BELOW = 99.5

/** Calculated (Turf) measurements, clearly separated from the stored record. */
function Calculated({ rows, warning }) {
  return (
    <section className="info-panel__calc" aria-label="Calculated measurements">
      <h3 className="info-panel__calc-title">Calculated measurements</h3>
      <dl className="info-panel__list">
        {rows.map(([label, value]) => (
          <Row key={label} label={label}>
            {value}
          </Row>
        ))}
      </dl>
      {warning && <p className="info-panel__warning">{warning}</p>}
      <p className="info-panel__note">{CALC_NOTE}</p>
    </section>
  )
}

const STATUS_LABEL = {
  MOCK: 'Demonstration (mock)',
  APPROVED: 'Approved',
  PENDING: 'Pending review',
  REJECTED: 'Rejected',
  DRAFT: 'Draft',
  ARCHIVED: 'Archived',
}

function Row({ label, children, mono = false }) {
  return (
    <div className="info-panel__row">
      <dt>{label}</dt>
      <dd className={mono ? 'mono' : undefined}>{children}</dd>
    </div>
  )
}

/**
 * Details for the selected plantation or barangay. Side panel on desktop, bottom sheet on phones.
 * @param {{ selection: null | { type: 'plantation', feature: object } | { type: 'barangay', feature: object, plantationCount: number, areas?: Array<{ id: string, plantation_code: string, variety?: string, area_ha: number }> }, onClose: () => void }} props
 */
export default function InfoPanel({ selection, onClose }) {
  const isPhone = useMediaQuery('(max-width: 767px)')
  const open = Boolean(selection)
  // Where focus was when the panel opened; closing puts it back (not on <body>).
  const returnTo = useRef(null)
  useEffect(() => {
    if (open) returnTo.current = document.activeElement
  }, [open])
  const close = () => {
    const back = returnTo.current
    onClose()
    if (back instanceof HTMLElement && back !== document.body && back.isConnected) back.focus()
  }

  // Escape closes the panel (listener only while it is open). Not when Escape belongs to a text field
  // (e.g. clearing the search) or another control already handled it.
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable="true"]')) return
      close()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  if (!selection) return null
  const p = selection.feature.properties

  return (
    <aside
      data-testid="info-panel"
      className={`info-panel ${isPhone ? 'info-panel--sheet' : 'info-panel--side'}`}
      aria-label="Selected feature details"
    >
      <header className="info-panel__header">
        <span className="info-panel__kind">
          {selection.type === 'plantation' ? 'Plantation area' : 'Barangay'}
        </span>
        <button type="button" className="icon-btn" onClick={close} aria-label="Close details">
          <X size={18} aria-hidden="true" />
        </button>
      </header>

      {selection.type === 'plantation' ? (
        <>
          <h2 className="info-panel__title mono">{p.plantation_code}</h2>
          {p.is_demo && <DemoDataBadge />}
          <dl className="info-panel__list">
            <Row label="Barangay">{p.barangay}</Row>
            <Row label="Variety">{varietyLabel(p.variety)}</Row>
            <Row label="Area">{`${Number(p.area_ha).toFixed(2)} ha`}</Row>
            <Row label="Date collected">{p.date_collected}</Row>
            <Row label="Status">{STATUS_LABEL[p.status] ?? p.status}</Row>
            <Row label="Source">{p.source}</Row>
          </dl>
          {p.is_demo && (
            <p className="info-panel__note">
              This polygon is illustrative and does not represent an actual banana plantation.
            </p>
          )}
          {selection.measurements && (
            <Calculated
              rows={[
                ['Calculated area', formatHa(selection.measurements.areaHa)],
                ['Perimeter', formatDistance(selection.measurements.perimeterM)],
                ['Inside its barangay', `${Math.round(selection.measurements.sharePct)}%`],
              ]}
              warning={selection.measurements.sharePct < PARTLY_OUTSIDE_BELOW ? 'Partly outside its barangay' : null}
            />
          )}
        </>
      ) : (
        <>
          <h2 className="info-panel__title">{p.name}</h2>
          <dl className="info-panel__list">
            <Row label="PSGC code" mono>
              {p.psgc_code}
            </Row>
            <Row label="Plantation areas">{String(selection.plantationCount ?? 0)}</Row>
          </dl>
          {selection.areas?.length > 0 && (
            <ul className="info-panel__areas">
              {selection.areas.map((a) => (
                <li key={a.id}>
                  <span className="info-panel__dot" style={{ '--swatch': varietyColor(a.variety) }} aria-hidden="true" />
                  {`${a.plantation_code} · ${varietyLabel(a.variety)} · ${Number(a.area_ha).toFixed(2)} ha`}
                </li>
              ))}
            </ul>
          )}
          {selection.countIsDemo && <DemoDataBadge className="info-panel__badge" />}
          {selection.measurements && (
            <Calculated
              rows={[
                ['Area', formatArea(selection.measurements.areaKm2)],
                ['Perimeter', `${selection.measurements.perimeterKm.toFixed(2)} km`],
                ['Neighbouring barangays', selection.measurements.neighbours.join(', ') || 'None found'],
              ]}
            />
          )}
          <p className="info-panel__note">Boundary: NAMRIA / PSA via OCHA HDX (CC BY-IGO).</p>
        </>
      )}
    </aside>
  )
}
