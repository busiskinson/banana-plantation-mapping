import { useEffect, useState } from 'react'
import { FlaskConical } from 'lucide-react'
import { listPlantationRecords } from '../../services/portal-service.js'
import StatusBadge from '../components/StatusBadge.jsx'
import LoadingBlock from '../../components/LoadingBlock.jsx'

const FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'PENDING', label: 'Pending review' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'ARCHIVED', label: 'Archived' },
]

export default function RecordsPage() {
  const [status, setStatus] = useState('')
  const [rows, setRows] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let alive = true
    listPlantationRecords({ status: status || undefined })
      .then((r) => {
        if (!alive) return
        setRows(r)
        setError(null)
      })
      .catch((e) => alive && setError(e.message))
    return () => {
      alive = false
    }
  }, [status])

  return (
    <section>
      <h1 className="portal-page__title">Plantation Records</h1>
      <p className="portal-page__lead">Every plantation area in the system. Editing comes in a later version.</p>

      <label className="field" style={{ maxWidth: 260, marginBottom: 'var(--space-4)' }}>
        <span>Status</span>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          {FILTERS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
      </label>

      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
      {rows === null && !error && <LoadingBlock rows={5} />}
      {rows && rows.length === 0 && <p className="muted">No records match this filter.</p>}
      {rows && rows.length > 0 && (
        <div className="table-wrap">
          <table className="data-table">
            <caption className="visually-hidden">Plantation records</caption>
            <thead>
              <tr>
                <th scope="col">Code</th>
                <th scope="col">Barangay</th>
                <th scope="col" className="num">Area (ha)</th>
                <th scope="col">Date collected</th>
                <th scope="col">Status</th>
                <th scope="col">Dataset</th>
                <th scope="col">Source</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="mono">
                    {r.plantation_code}
                    {r.is_demo && (
                      <span className="visually-hidden"> (demonstration data)</span>
                    )}
                    {r.is_demo && <FlaskConical size={12} aria-hidden="true" style={{ marginLeft: 6, color: 'var(--demo)' }} />}
                  </td>
                  <td>{r.barangay}</td>
                  <td className="num">{r.area_ha.toFixed(2)}</td>
                  <td>{r.date_collected}</td>
                  <td>
                    <StatusBadge status={r.status} />
                  </td>
                  <td>{r.dataset_name}</td>
                  <td>{r.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
