import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, FileUp } from 'lucide-react'
import { parseUpload } from '../../lib/upload/parse.js'
import { toRpcFeatures, validateFeatures } from '../../lib/upload/validate.js'
import { getBoundaries } from '../../services/map-service.js'
import { createAndSubmitDataset, listDataSources, uploadOriginalFile } from '../../services/portal-service.js'
import DemoDataBadge from '../../components/DemoDataBadge.jsx'
import PreviewMap from '../components/PreviewMap.jsx'
import ValidationTable from '../components/ValidationTable.jsx'
import './UploadPage.css'

const isDemoFile = (features) => features.some((f) => /\bDEMO\b/.test(String(f.properties?.remarks ?? '')))
const newTempId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()))

export default function UploadPage() {
  const [boundaries, setBoundaries] = useState(null)
  const [sources, setSources] = useState([])
  const [file, setFile] = useState(null)
  const [parsed, setParsed] = useState(null) // { format, features }
  const [name, setName] = useState('')
  const [sourceId, setSourceId] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null) // { name, count }

  useEffect(() => {
    Promise.all([getBoundaries(), listDataSources()])
      .then(([b, s]) => {
        setBoundaries(b)
        setSources(s)
      })
      .catch((e) => setError(e.message))
  }, [])

  const result = useMemo(
    () => (parsed && boundaries ? validateFeatures(parsed.features, boundaries) : null),
    [parsed, boundaries],
  )
  const errorIndexes = useMemo(() => (result ? result.rows.filter((r) => r.errors.length).map((r) => r.index) : []), [result])
  const demo = parsed ? isDemoFile(parsed.features) : false

  const onFile = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = '' // lets the same (corrected) file be chosen again
    setError(null)
    setDone(null)
    setParsed(null)
    if (!f) return
    setFile(f)
    try {
      const p = await parseUpload(f)
      setParsed(p)
      setName(f.name.replace(/\.[^.]+$/, ''))
      const demoSource = sources.find((s) => s.type === 'demo')
      const firstReal = sources.find((s) => s.type !== 'demo')
      setSourceId((isDemoFile(p.features) ? demoSource : firstReal)?.id ?? '')
    } catch (err) {
      setError(err.message)
    }
  }

  const selectedSource = sources.find((s) => s.id === sourceId)
  const demoMismatch = demo && selectedSource?.type !== 'demo'
  const canSubmit = !!result && result.errorCount === 0 && name.trim() !== '' && !demoMismatch && !busy
  const ready = !!boundaries && sources.length > 0

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!canSubmit) return
    setBusy(true)
    setError(null)
    try {
      const path = await uploadOriginalFile(file, newTempId())
      await createAndSubmitDataset({
        name: name.trim(),
        dataSourceId: sourceId || null,
        fileFormat: parsed.format,
        originalFilePath: path,
        features: toRpcFeatures(result.rows, boundaries.barangays),
      })
      setDone({ name: name.trim(), count: result.rows.length })
      setParsed(null)
      setFile(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="upload">
      <h1 className="portal-page__title">Upload Data</h1>
      <p className="portal-page__lead">
        Upload plantation boundaries as GeoJSON, CSV with a <code>wkt</code> polygon column, a zipped Shapefile, KML or KMZ.
        Each feature needs a <code>barangay</code> and a <code>date_collected</code> (YYYY-MM-DD). Coordinates must be
        longitude/latitude (EPSG:4326).
      </p>

      {done && (
        <div className="notice notice--success" role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          <div>
            <strong>Submitted for review</strong>
            <p>
              “{done.name}” ({done.count} feature{done.count === 1 ? '' : 's'}) is waiting in{' '}
              <Link to="/portal/verification">Verification</Link>.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={onSubmit} className="upload__form">
        <label className="dropzone">
          <FileUp size={22} aria-hidden="true" />
          <span className="dropzone__title">Choose a plantation file</span>
          <span className="dropzone__hint" id="upload-formats">
            .geojson · .json · .csv · .zip (Shapefile) · .kml · .kmz
          </span>
          <input
            type="file"
            className="visually-hidden"
            aria-label="Choose a plantation file"
            aria-describedby="upload-formats"
            disabled={!ready}
            onChange={onFile}
          />
        </label>

        {error && (
          <p className="notice notice--error" role="alert">
            {error}
          </p>
        )}

        {result && (
          <>
            <div className="upload__summary" data-testid="upload-summary">
              <span>
                <strong>{result.rows.length}</strong> feature{result.rows.length === 1 ? '' : 's'} ·{' '}
                <strong className={result.errorCount ? 'text-error' : 'text-ok'}>{result.errorCount}</strong> with errors
              </span>
              {demo && <DemoDataBadge />}
            </div>

            <PreviewMap boundaries={boundaries} features={{ type: 'FeatureCollection', features: parsed.features }} errorIndexes={errorIndexes} />
            <ValidationTable rows={result.rows} />

            <div className="upload__fields">
              <label className="field">
                <span>Dataset name</span>
                <input value={name} onChange={(e) => setName(e.target.value)} required />
              </label>
              <label className="field">
                <span>Data source</span>
                <select value={sourceId} onChange={(e) => setSourceId(e.target.value)}>
                  <option value="">— Not specified —</option>
                  {sources.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {demoMismatch && (
              <p className="upload__blocked">
                This is a DEMO file. Choose the "Demonstration data" source so it stays labelled as demonstration data.
              </p>
            )}
            {result.errorCount > 0 && (
              <p className="upload__blocked">Fix the rows marked in red (in QGIS or the source file) and choose the file again.</p>
            )}
            <button type="submit" className="btn btn-primary" disabled={!canSubmit}>
              {busy ? 'Submitting…' : 'Submit for review'}
            </button>
          </>
        )}
      </form>
    </section>
  )
}
