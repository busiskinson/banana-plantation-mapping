import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Clock, Database, Map as MapIcon, MapPin, XCircle } from 'lucide-react'
import { getPortalStats } from '../../services/portal-service.js'
import DemoDataBadge from '../../components/DemoDataBadge.jsx'
import './OverviewPage.css'
import LoadingBlock from '../../components/LoadingBlock.jsx'

export default function OverviewPage() {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    getPortalStats().then(setStats).catch((e) => setError(e.message))
  }, [])

  const cards = stats && [
    { label: 'Total mapped area', value: `${stats.approvedAreaHa.toFixed(2)} ha`, hint: 'approved data', icon: MapIcon },
    { label: 'Approved records', value: stats.approvedRecords, icon: CheckCircle2 },
    { label: 'Barangays represented', value: stats.barangaysRepresented, icon: MapPin },
    { label: 'Pending submissions', value: stats.byStatus.PENDING, to: '/portal/verification', icon: Clock },
    { label: 'Approved datasets', value: stats.byStatus.APPROVED, icon: Database },
    { label: 'Rejected datasets', value: stats.byStatus.REJECTED, icon: XCircle },
  ]
  const empty = stats && stats.approvedRecords === 0 && stats.byStatus.PENDING === 0 && stats.byStatus.REJECTED === 0

  return (
    <section>
      <h1 className="portal-page__title">Overview</h1>
      <p className="portal-page__lead">Summary of plantation data in the system.</p>

      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
      {!stats && !error && <LoadingBlock rows={4} variant="cards" />}

      {stats && (
        <>
          {stats.hasDemo && (
            <p className="overview__demo">
              <DemoDataBadge /> Some approved data is demonstration data.
            </p>
          )}
          <ul className="stat-grid">
            {cards.map((c) => (
              <li key={c.label} className="stat-card">
                <span className="stat-card__icon">
                  <c.icon size={18} aria-hidden="true" />
                </span>
                <span className="stat-card__label">{c.label}</span>
                <span className="stat-card__value">{c.value}</span>
                {c.hint && <span className="stat-card__hint">{c.hint}</span>}
                {c.to && c.value > 0 && (
                  <Link to={c.to} className="stat-card__link">
                    Review now
                  </Link>
                )}
              </li>
            ))}
          </ul>
          {empty && (
            <div className="empty-panel">
              <p>No verified data yet. Upload a dataset to begin.</p>
              <Link to="/portal/upload" className="btn btn-primary">
                Upload data
              </Link>
            </div>
          )}
        </>
      )}
    </section>
  )
}
