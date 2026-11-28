import { useEffect, useState } from 'react'
import { getActivity } from '../../services/portal-service.js'
import './ActivityPage.css'
import LoadingBlock from '../../components/LoadingBlock.jsx'

const PAGE = 50
const ROLE = { agriculturist: 'Municipal Agriculturist', admin: 'System Administrator' }
const FILTERS = [
  { value: '', label: 'All activity' },
  { value: 'dataset.created', label: 'Uploads' },
  { value: 'dataset.submitted', label: 'Submissions' },
  { value: 'dataset.approved', label: 'Approvals' },
  { value: 'dataset.rejected', label: 'Rejections' },
  { value: 'plantation.updated', label: 'Record edits' },
  { value: 'user.created', label: 'New accounts' },
  { value: 'user.role_changed', label: 'Role changes' },
]

/** Turns one activity_logs row into a plain sentence. */
function describeActivity(a) {
  const who = a.actor_name ?? 'System'
  const d = a.details ?? {}
  switch (a.action) {
    case 'dataset.created':
      return `${who} uploaded “${d.name ?? 'a dataset'}”${d.features ? ` (${d.features} feature${d.features === 1 ? '' : 's'})` : ''}`
    case 'dataset.submitted':
      return `${who} submitted a dataset for review`
    case 'dataset.approved':
      return `${who} approved a dataset${d.self_review ? ' (self-approved)' : ''}`
    case 'dataset.rejected':
      return `${who} rejected a dataset${d.reason ? `: “${d.reason}”` : ''}`
    case 'dataset.archived':
      return `${who}'s approval archived an older version of a dataset`
    case 'dataset.published':
      return `${who} published a dataset`
    case 'dataset.unpublished':
      return `${who} unpublished a dataset`
    case 'plantation.updated':
      return `${who} edited record ${d.plantation_code ?? ''}`.trim()
    case 'user.created':
      return `${who} created an account (${ROLE[d.role] ?? d.role ?? 'no role'})`
    case 'user.role_changed':
      return `${who} changed an account's role to ${ROLE[d.role] ?? 'no access'}`
    case 'user.activated':
      return `${who} activated an account`
    case 'user.deactivated':
      return `${who} deactivated an account`
    case 'user.password_changed':
      return `${who} changed their password`
    default:
      return `${who}: ${a.action}`
  }
}

const fmt = (iso) => new Date(iso).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })

export default function ActivityPage() {
  const [action, setAction] = useState('')
  const [offset, setOffset] = useState(0)
  const [loaded, setLoaded] = useState(null) // { key, rows }
  const [error, setError] = useState(null)
  const key = `${action}|${offset}`

  useEffect(() => {
    let alive = true
    getActivity({ limit: PAGE, offset, action: action || null }).then(
      (rows) => alive && setLoaded({ key: `${action}|${offset}`, rows }),
      (e) => alive && setError(e.message),
    )
    return () => {
      alive = false
    }
  }, [action, offset])

  const rows = loaded?.key === key ? loaded.rows : null

  return (
    <section className="activity">
      <h1 className="portal-page__title">Activity History</h1>
      <p className="portal-page__lead">Every upload, review and account change, newest first.</p>

      <label className="field activity__filter">
        <span>Show</span>
        <select
          value={action}
          onChange={(e) => {
            setAction(e.target.value)
            setOffset(0)
          }}
        >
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
      {!rows && !error && <LoadingBlock rows={5} />}
      {rows && rows.length === 0 && <p className="muted">No activity to show.</p>}
      {rows && rows.length > 0 && (
        <ol className="activity__list">
          {rows.map((a) => (
            <li key={a.id} className="activity__item">
              <time dateTime={a.created_at}>{fmt(a.created_at)}</time>
              <span>{describeActivity(a)}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="activity__pager">
        <button type="button" className="btn btn-ghost" disabled={offset === 0} onClick={() => setOffset((o) => Math.max(o - PAGE, 0))}>
          Newer
        </button>
        <button type="button" className="btn btn-ghost" disabled={!rows || rows.length < PAGE} onClick={() => setOffset((o) => o + PAGE)}>
          Older
        </button>
      </div>
    </section>
  )
}
