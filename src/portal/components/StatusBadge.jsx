import './StatusBadge.css'

const LABELS = {
  MOCK: 'Demonstration',
  DRAFT: 'Draft',
  PENDING: 'Pending review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  ARCHIVED: 'Archived',
}

/** Status shown as text plus color — never color alone. */
export default function StatusBadge({ status }) {
  return <span className={`status-badge status-badge--${String(status).toLowerCase()}`}>{LABELS[status] ?? status}</span>
}
