import { useEffect, useState } from 'react'
import { getSetting, setShowDemoData } from '../../../services/portal-service.js'
import DemoDataBadge from '../../../components/DemoDataBadge.jsx'
import './SettingsPage.css'
import LoadingBlock from '../../../components/LoadingBlock.jsx'

export default function SettingsPage() {
  const [showDemo, setShowDemo] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let alive = true
    getSetting('show_demo_data').then(
      (v) => alive && setShowDemo(v === true),
      (e) => alive && setError(e.message),
    )
    return () => {
      alive = false
    }
  }, [])

  const toggle = async () => {
    setBusy(true)
    setError(null)
    try {
      await setShowDemoData(!showDemo)
      setShowDemo(!showDemo)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section>
      <h1 className="portal-page__title">System Settings</h1>
      <p className="portal-page__lead">Settings that affect what the public sees.</p>
      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
      {showDemo === null && !error && <LoadingBlock rows={1} />}
      {showDemo !== null && (
        <div className="setting">
          <div className="setting__text">
            <span className="setting__label" id="demo-label">
              Show demonstration data on the public map
            </span>
            <p>
              Approved datasets uploaded with the “Demonstration data” source are hidden from the public by default.
              When shown, they keep their <DemoDataBadge /> label.
            </p>
            <p className="setting__state" role="status">
              {showDemo
                ? 'Demonstration data is visible on the public map (labelled).'
                : 'Demonstration data is hidden from the public map.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={showDemo}
            aria-labelledby="demo-label"
            className={`switch ${showDemo ? 'is-on' : ''}`}
            disabled={busy}
            onClick={toggle}
          >
            <span className="switch__knob" aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  )
}
