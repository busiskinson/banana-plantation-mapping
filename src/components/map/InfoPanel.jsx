import { X } from 'lucide-react'
import DemoDataBadge from '../DemoDataBadge.jsx'
import useMediaQuery from '../../hooks/useMediaQuery.js'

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
 * @param {{ selection: null | { type: 'plantation', feature: object } | { type: 'barangay', feature: object, plantationCount: number }, onClose: () => void }} props
 */
export default function InfoPanel({ selection, onClose }) {
  const isPhone = useMediaQuery('(max-width: 767px)')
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
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close details">
          <X size={18} aria-hidden="true" />
        </button>
      </header>

      {selection.type === 'plantation' ? (
        <>
          <h2 className="info-panel__title mono">{p.plantation_code}</h2>
          {p.is_demo && <DemoDataBadge />}
          <dl className="info-panel__list">
            <Row label="Barangay">{p.barangay}</Row>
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
        </>
      ) : (
        <>
          <h2 className="info-panel__title">{p.name}</h2>
          <dl className="info-panel__list">
            <Row label="PSGC code" mono>
              {p.psgc_code}
            </Row>
            <Row label="Sample plantation areas">{String(selection.plantationCount ?? 0)}</Row>
          </dl>
          {selection.countIsDemo && <DemoDataBadge className="info-panel__badge" />}
          <p className="info-panel__note">Boundary: NAMRIA / PSA via OCHA HDX (CC BY-IGO).</p>
        </>
      )}
    </aside>
  )
}
