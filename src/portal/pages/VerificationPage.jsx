import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, UserCheck, X } from 'lucide-react'
import useAuth from '../../auth/useAuth.js'
import { getBoundaries } from '../../services/map-service.js'
import { getDatasetFeatures, listDatasets, reviewDataset } from '../../services/portal-service.js'
import DemoDataBadge from '../../components/DemoDataBadge.jsx'
import PreviewMap from '../components/PreviewMap.jsx'
import RejectDialog from '../components/RejectDialog.jsx'
import './VerificationPage.css'

const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' }) : '—')

export default function VerificationPage() {
  const { user } = useAuth()
  const [pending, setPending] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [loaded, setLoaded] = useState(null) // { id, fc } for the selected dataset
  const [boundaries, setBoundaries] = useState(null)
  const [rejecting, setRejecting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)
  const [error, setError] = useState(null)

  const applyList = useCallback((rows) => {
    setPending(rows)
    setSelectedId((cur) => (rows.some((r) => r.id === cur) ? cur : rows[0]?.id ?? null))
  }, [])

  const refresh = useCallback(
    () => listDatasets({ status: 'PENDING' }).then(applyList, (e) => setError(e.message)),
    [applyList],
  )

  useEffect(() => {
    let alive = true
    listDatasets({ status: 'PENDING' }).then(
      (rows) => alive && applyList(rows),
      (e) => alive && setError(e.message),
    )
    getBoundaries().then((b) => alive && setBoundaries(b), () => {})
    return () => {
      alive = false
    }
  }, [applyList])

  useEffect(() => {
    if (!selectedId) return undefined
    let alive = true
    getDatasetFeatures(selectedId).then(
      (fc) => alive && setLoaded({ id: selectedId, fc }),
      (e) => alive && setError(e.message),
    )
    return () => {
      alive = false
    }
  }, [selectedId])

  // Only show polygons that belong to the dataset currently selected.
  const features = loaded?.id === selectedId ? loaded.fc : null

  const selected = pending?.find((d) => d.id === selectedId) ?? null

  const decide = async (decision, reason) => {
    setBusy(true)
    setError(null)
    try {
      if (decision === 'APPROVED') await reviewDataset(selected.id, 'APPROVED')
      else await reviewDataset(selected.id, 'REJECTED', reason)
      setMessage(`${decision === 'APPROVED' ? 'Approved' : 'Rejected'} “${selected.name}”.`)
      setRejecting(false)
      await refresh()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="verify">
      <h1 className="portal-page__title">Verification</h1>
      <p className="portal-page__lead">
        Review submitted datasets. The Municipal Agriculturist or an administrator can approve or reject. Approved data is
        published on the public map; rejected data stays private with the reason you give.
      </p>

      {message && (
        <p className="notice notice--success" role="status">
          <Check size={16} aria-hidden="true" /> {message}
        </p>
      )}
      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}

      {pending === null ? (
        <p className="muted">Loading submissions…</p>
      ) : pending.length === 0 ? (
        <div className="empty-panel">
          <p>No datasets are waiting for review.</p>
          <Link to="/portal/upload" className="btn btn-ghost">
            Upload data
          </Link>
        </div>
      ) : (
        <div className="verify__layout">
          <ul className="verify__list" aria-label="Datasets waiting for review">
            {pending.map((d) => (
              <li key={d.id}>
                <button
                  type="button"
                  className={`verify__item ${d.id === selectedId ? 'is-selected' : ''}`}
                  aria-pressed={d.id === selectedId}
                  onClick={() => setSelectedId(d.id)}
                >
                  <span className="verify__item-name">{d.name}</span>
                  <span className="verify__item-meta">
                    {d.feature_count} feature{d.feature_count === 1 ? '' : 's'} · {d.total_area_ha.toFixed(2)} ha
                  </span>
                  {d.is_demo && <DemoDataBadge />}
                </button>
              </li>
            ))}
          </ul>

          {selected && (
            <article className="verify__detail" aria-labelledby="verify-title">
              <h2 id="verify-title">{selected.name}</h2>
              <dl className="verify__facts">
                <div>
                  <dt>Uploaded by</dt>
                  <dd>{selected.uploaded_by_name ?? '—'}</dd>
                </div>
                <div>
                  <dt>Submitted</dt>
                  <dd>{fmtDate(selected.submitted_at)}</dd>
                </div>
                <div>
                  <dt>Data source</dt>
                  <dd>{selected.data_source_name ?? 'Not specified'}</dd>
                </div>
                <div>
                  <dt>Features · area</dt>
                  <dd>
                    {selected.feature_count} · {selected.total_area_ha.toFixed(2)} ha
                  </dd>
                </div>
              </dl>

              {selected.uploaded_by === user?.id && (
                <p className="verify__self">
                  <UserCheck size={16} aria-hidden="true" />
                  You uploaded this dataset — approving it will be recorded as self-approved.
                </p>
              )}

              <PreviewMap
                boundaries={boundaries}
                features={features ?? { type: 'FeatureCollection', features: [] }}
                label={`Map of ${selected.name}`}
              />

              {features && (
                <div className="table-wrap">
                  <table className="data-table">
                    <caption className="visually-hidden">Plantation areas in {selected.name}</caption>
                    <thead>
                      <tr>
                        <th scope="col">Code</th>
                        <th scope="col">Barangay</th>
                        <th scope="col" className="num">Area (ha)</th>
                        <th scope="col">Date collected</th>
                      </tr>
                    </thead>
                    <tbody>
                      {features.features.map((f) => (
                        <tr key={f.properties.id}>
                          <td className="mono">{f.properties.plantation_code}</td>
                          <td>{f.properties.barangay}</td>
                          <td className="num">{Number(f.properties.area_ha).toFixed(2)}</td>
                          <td>{f.properties.date_collected}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="verify__actions">
                <button type="button" className="btn btn-primary" disabled={busy} onClick={() => decide('APPROVED')}>
                  <Check size={16} aria-hidden="true" /> Approve
                </button>
                <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setRejecting(true)}>
                  <X size={16} aria-hidden="true" /> Reject
                </button>
              </div>
            </article>
          )}
        </div>
      )}

      <RejectDialog
        open={rejecting}
        datasetName={selected?.name ?? ''}
        busy={busy}
        onConfirm={(reason) => decide('REJECTED', reason)}
        onCancel={() => setRejecting(false)}
      />
    </section>
  )
}
