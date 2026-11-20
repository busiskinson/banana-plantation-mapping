import { AlertTriangle, CheckCircle2, Info } from 'lucide-react'
import './ValidationTable.css'

/**
 * One row per uploaded feature, with its problems listed next to it.
 * @param {{ rows: Array<{ index: number, feature: object, errors: string[], warnings: string[], barangay?: object, code: string, areaHa: number|null, date: string|null }> }} props
 */
export default function ValidationTable({ rows }) {
  return (
    <div className="table-wrap">
      <table className="data-table validation-table">
        <caption className="visually-hidden">Validation results for each uploaded feature</caption>
        <thead>
          <tr>
            <th scope="col">Row</th>
            <th scope="col">Code</th>
            <th scope="col">Barangay</th>
            <th scope="col" className="num">Area (ha)</th>
            <th scope="col">Date collected</th>
            <th scope="col">Check</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.index} className={r.errors.length ? 'has-error' : undefined}>
              <td className="num">{r.index + 1}</td>
              <td className="mono">{r.code}</td>
              <td>{r.barangay?.properties.name ?? String(r.feature.properties?.barangay ?? '—')}</td>
              <td className="num">{r.areaHa !== null ? r.areaHa.toFixed(2) : '—'}</td>
              <td>{r.date ?? '—'}</td>
              <td>
                {r.errors.length === 0 && r.warnings.length === 0 && (
                  <span className="check check--ok">
                    <CheckCircle2 size={14} aria-hidden="true" /> OK
                  </span>
                )}
                <ul className="check-list">
                  {r.errors.map((e) => (
                    <li key={e} className="check check--error">
                      <AlertTriangle size={14} aria-hidden="true" />
                      <span>{e}</span>
                    </li>
                  ))}
                  {r.warnings.map((w) => (
                    <li key={w} className="check check--warn">
                      <Info size={14} aria-hidden="true" />
                      <span>{w}</span>
                    </li>
                  ))}
                </ul>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
