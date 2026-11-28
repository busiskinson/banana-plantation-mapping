import { useEffect, useState } from 'react'
import { ClipboardList, Download } from 'lucide-react'
import { getReportData } from '../../services/portal-service.js'
import { downloadCSV, toCSV } from '../../lib/csv.js'
import DemoDataBadge from '../../components/DemoDataBadge.jsx'
import BarChart from '../components/BarChart.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import './ReportsPage.css'
import LoadingBlock from '../../components/LoadingBlock.jsx'

const BARANGAY_COLS = [
  { key: 'barangay', label: 'Barangay' },
  { key: 'area_ha', label: 'Area (ha)' },
  { key: 'records', label: 'Records' },
]
const STATUS_COLS = [
  { key: 'status', label: 'Status' },
  { key: 'count', label: 'Datasets' },
]
const DATASET_COLS = [
  { key: 'name', label: 'Dataset' },
  { key: 'status', label: 'Status' },
  { key: 'source', label: 'Source' },
  { key: 'features', label: 'Features' },
  { key: 'area_ha', label: 'Area (ha)' },
  { key: 'submitted_at', label: 'Submitted' },
  { key: 'reviewed_at', label: 'Reviewed' },
  { key: 'is_demo', label: 'Demonstration data' },
]
const STATUS_ORDER = ['APPROVED', 'PENDING', 'REJECTED', 'DRAFT', 'ARCHIVED']
const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en-PH') : '—')

function CsvButton({ filename, rows, columns }) {
  return (
    <button type="button" className="btn btn-ghost btn-sm" onClick={() => downloadCSV(filename, toCSV(rows, columns))}>
      <Download size={14} aria-hidden="true" /> Download CSV
    </button>
  )
}

export default function ReportsPage() {
  const [includeDemo, setIncludeDemo] = useState(false)
  const [loaded, setLoaded] = useState(null) // { includeDemo, data }
  const [error, setError] = useState(null)

  useEffect(() => {
    let alive = true
    getReportData({ includeDemo }).then(
      (data) => alive && setLoaded({ includeDemo, data }),
      (e) => alive && setError(e.message),
    )
    return () => {
      alive = false
    }
  }, [includeDemo])

  const data = loaded?.includeDemo === includeDemo ? loaded.data : null
  const statusRows = data ? STATUS_ORDER.map((s) => ({ status: s, count: data.byStatus[s] ?? 0 })) : []

  return (
    <section className="reports">
      <h1 className="portal-page__title">Reports</h1>
      <p className="portal-page__lead">Summaries of plantation data in the system. Area totals count approved data only.</p>

      <label className="reports__toggle">
        <input type="checkbox" checked={includeDemo} onChange={(e) => setIncludeDemo(e.target.checked)} />
        Include demonstration data
      </label>
      {data?.hasDemo && (
        <p className="reports__demo">
          <DemoDataBadge /> These figures include demonstration data.
        </p>
      )}

      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
      {!data && !error && <LoadingBlock rows={4} />}

      {data && (
        <>
          <section className="report-card" aria-labelledby="r-brgy">
            <header className="report-card__head">
              <h2 id="r-brgy">Plantation area by barangay</h2>
              <CsvButton filename="area-by-barangay.csv" rows={data.byBarangay} columns={BARANGAY_COLS} />
            </header>
            {data.byBarangay.length === 0 ? (
              <p className="muted">No approved plantation data yet.</p>
            ) : (
              <>
                <BarChart
                  title="Area by barangay"
                  unit="ha"
                  data={data.byBarangay.map((b) => ({ label: b.barangay, value: b.area_ha }))}
                />
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th scope="col">Barangay</th>
                        <th scope="col" className="num">Area (ha)</th>
                        <th scope="col" className="num">Records</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.byBarangay.map((b) => (
                        <tr key={b.barangay}>
                          <td>{b.barangay}</td>
                          <td className="num">{b.area_ha.toFixed(2)}</td>
                          <td className="num">{b.records}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>

          <section className="report-card" aria-labelledby="r-status">
            <header className="report-card__head">
              <h2 id="r-status">Datasets by status</h2>
              <CsvButton filename="datasets-by-status.csv" rows={statusRows} columns={STATUS_COLS} />
            </header>
            <ul className="status-strip">
              {statusRows.map((r) => (
                <li key={r.status}>
                  <StatusBadge status={r.status} /> <strong>{r.count}</strong>
                </li>
              ))}
            </ul>
          </section>

          <section className="report-card" aria-labelledby="r-datasets">
            <header className="report-card__head">
              <h2 id="r-datasets">Datasets</h2>
              <CsvButton filename="datasets.csv" rows={data.datasets} columns={DATASET_COLS} />
            </header>
            {data.datasets.length === 0 ? (
              <p className="muted">No datasets yet.</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Dataset</th>
                      <th scope="col">Status</th>
                      <th scope="col">Source</th>
                      <th scope="col" className="num">Features</th>
                      <th scope="col" className="num">Area (ha)</th>
                      <th scope="col">Submitted</th>
                      <th scope="col">Reviewed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.datasets.map((d, i) => (
                      <tr key={`${d.name}-${i}`}>
                        <td>
                          {d.name} {d.is_demo && <DemoDataBadge />}
                        </td>
                        <td>
                          <StatusBadge status={d.status} />
                        </td>
                        <td>{d.source || '—'}</td>
                        <td className="num">{d.features}</td>
                        <td className="num">{d.area_ha.toFixed(2)}</td>
                        <td>{fmtDate(d.submitted_at)}</td>
                        <td>{fmtDate(d.reviewed_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="report-card" aria-labelledby="r-accuracy">
            <header className="report-card__head">
              <h2 id="r-accuracy">Accuracy assessment</h2>
            </header>
            <div className="empty-state">
              <ClipboardList size={20} aria-hidden="true" />
              <p>Accuracy assessment data has not yet been provided.</p>
            </div>
          </section>
        </>
      )}
    </section>
  )
}
