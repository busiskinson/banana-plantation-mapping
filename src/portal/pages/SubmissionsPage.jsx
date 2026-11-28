import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Pencil, Send } from 'lucide-react'
import { getDatasetFeatures, listMySubmissions, submitDataset, updatePlantation } from '../../services/portal-service.js'
import DemoDataBadge from '../../components/DemoDataBadge.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import EditPlantationDialog from '../components/EditPlantationDialog.jsx'
import './SubmissionsPage.css'
import LoadingBlock from '../../components/LoadingBlock.jsx'

export default function SubmissionsPage() {
  const [subs, setSubs] = useState(null)
  const [openId, setOpenId] = useState(null)
  const [records, setRecords] = useState(null) // { id, rows }
  const [editing, setEditing] = useState(null)
  const [dialogError, setDialogError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)
  const [error, setError] = useState(null)

  const load = useCallback(() => listMySubmissions().then(setSubs, (e) => setError(e.message)), [])

  useEffect(() => {
    let alive = true
    listMySubmissions().then(
      (s) => alive && setSubs(s),
      (e) => alive && setError(e.message),
    )
    return () => {
      alive = false
    }
  }, [])

  const openRecords = async (id) => {
    setOpenId(id)
    try {
      const fc = await getDatasetFeatures(id)
      setRecords({ id, rows: fc.features.map((f) => f.properties) })
    } catch (e) {
      setError(e.message)
    }
  }

  const save = async (values) => {
    setBusy(true)
    setDialogError(null)
    try {
      await updatePlantation(editing.id, values)
      setEditing(null)
      await openRecords(openId)
    } catch (e) {
      setDialogError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const resubmit = async (s) => {
    setBusy(true)
    setError(null)
    try {
      await submitDataset(s.id)
      setMessage(`“${s.name}” was resubmitted for review.`)
      setOpenId(null)
      setRecords(null)
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const shown = records && records.id === openId ? records.rows : null

  return (
    <section className="subs">
      <h1 className="portal-page__title">My submissions</h1>
      <p className="portal-page__lead">
        Datasets you uploaded that were rejected (or not yet submitted). Read the reason, fix the records, and resubmit — or
        upload a corrected file on <Link to="/portal/upload">Upload Data</Link>.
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
      {subs === null && !error && <LoadingBlock rows={3} />}
      {subs?.length === 0 && <p className="muted">You have no draft or rejected submissions.</p>}

      <ul className="subs__list">
        {subs?.map((s) => (
          <li key={s.id} className="subs__card">
            <div className="subs__head">
              <h2>{s.name}</h2>
              <StatusBadge status={s.status} />
              {s.is_demo && <DemoDataBadge />}
            </div>
            {s.review_reason && (
              <div className="subs__reason">
                <span>Reason for rejection</span>
                <p>{s.review_reason}</p>
              </div>
            )}
            <p className="muted">
              {s.feature_count} record{s.feature_count === 1 ? '' : 's'}
            </p>
            <div className="subs__actions">
              <button type="button" className="btn btn-ghost" onClick={() => openRecords(s.id)}>
                <Pencil size={14} aria-hidden="true" /> Edit records
              </button>
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => resubmit(s)}>
                <Send size={14} aria-hidden="true" /> Resubmit
              </button>
            </div>

            {openId === s.id && shown && (
              <div className="table-wrap">
                <table className="data-table">
                  <caption className="visually-hidden">Records in {s.name}</caption>
                  <thead>
                    <tr>
                      <th scope="col">Code</th>
                      <th scope="col">Barangay</th>
                      <th scope="col" className="num">Area (ha)</th>
                      <th scope="col">Date collected</th>
                      <th scope="col">Remarks</th>
                      <th scope="col">
                        <span className="visually-hidden">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((r) => (
                      <tr key={r.id}>
                        <td className="mono">{r.plantation_code}</td>
                        <td>{r.barangay}</td>
                        <td className="num">{Number(r.area_ha).toFixed(2)}</td>
                        <td>{r.date_collected}</td>
                        <td>{r.remarks ?? '—'}</td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            aria-label={`Edit ${r.plantation_code}`}
                            onClick={() => {
                              setDialogError(null)
                              setEditing(r)
                            }}
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </li>
        ))}
      </ul>

      <EditPlantationDialog record={editing} busy={busy} error={dialogError} onSave={save} onCancel={() => setEditing(null)} />
    </section>
  )
}
