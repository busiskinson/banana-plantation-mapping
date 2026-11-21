import { useMemo, useState } from 'react'
import { Check, PenLine, Trash2, Undo2, X } from 'lucide-react'
import DrawMap from './DrawMap.jsx'
import DemoDataBadge from '../../components/DemoDataBadge.jsx'
import { drawnFile, fieldsToFeatureCollection, todayISO } from '../../lib/draw/drawDraft.js'
import { parseUpload } from '../../lib/upload/parse.js'
import { toRpcFeatures, validateFeatures } from '../../lib/upload/validate.js'
import { isDemoFile } from '../../lib/upload/demo.js'
import { areaHa, formatHa } from '../../lib/gis/analysis.js'
import { VARIETIES } from '../../components/map/varieties.js'
import { createAndSubmitDataset, uploadOriginalFile } from '../../services/portal-service.js'
import './DrawPanel.css'

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()))

/**
 * "Draw on map": trace plantation fields, fill a short form per field, submit like an uploaded file.
 * @param {{
 *   boundaries: { municipality: object, barangays: object } | null,
 *   sources: Array<{ id: string, name: string, type: string }>,
 *   draft: { fields: import('../../lib/draw/drawDraft.js').DrawnField[] },
 *   dispatch: (action: object) => void,
 *   meta: { name: string | null, sourceId: string | null },  // null = not changed by the user yet
 *   setMeta: (m: object) => void,
 *   onSubmitted: (r: { name: string, count: number }) => void,
 *   loadError?: string | null, // boundaries / data sources could not be loaded
 * }} props
 */
export default function DrawPanel({ boundaries, sources, draft, dispatch, meta, setMeta, onSubmitted, loadError = null }) {
  const [drawing, setDrawing] = useState(false)
  const [undoSignal, setUndoSignal] = useState(0)
  const [finishSignal, setFinishSignal] = useState(0)
  const [selectedId, setSelectedId] = useState(null)
  const [draftAreaHa, setDraftAreaHa] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const today = todayISO()
  const fields = draft.fields

  const features = useMemo(() => fieldsToFeatureCollection(fields).features, [fields])
  // The same checks as uploaded files (inside Guindulman, valid shape, barangay, date, duplicate codes).
  const result = useMemo(() => (boundaries && fields.length ? validateFeatures(features, boundaries) : null), [boundaries, features, fields.length])
  const rowFor = (i) => result?.rows[i]
  const demo = isDemoFile(features)

  const demoSource = sources.find((s) => s.type === 'demo')
  const firstReal = sources.find((s) => s.type !== 'demo')
  const name = meta.name ?? `Drawn fields ${today}`
  const sourceId = meta.sourceId ?? ((demo ? demoSource : firstReal)?.id ?? '')
  const selectedSource = sources.find((s) => s.id === sourceId)
  const demoMismatch = demo && selectedSource?.type !== 'demo'
  const canSubmit = !!result && result.errorCount === 0 && name.trim() !== '' && !demoMismatch && !busy && !drawing

  const barangayNames = useMemo(
    () => (boundaries?.barangays.features ?? []).map((f) => f.properties.name).sort((a, b) => a.localeCompare(b)),
    [boundaries],
  )

  const onCreate = (geometry) => {
    const id = newId()
    dispatch({ type: 'add', id, geometry, barangays: boundaries.barangays, today })
    setDrawing(false)
    setSelectedId(id)
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!canSubmit) return
    setBusy(true)
    setError(null)
    try {
      const file = drawnFile(fields, today)
      // Read the file back exactly as an upload would, then submit it the same way.
      const parsed = await parseUpload(file)
      const checked = validateFeatures(parsed.features, boundaries)
      if (checked.errorCount) throw new Error('Some fields have problems. Fix the fields marked in red.')
      const path = await uploadOriginalFile(file, newId())
      await createAndSubmitDataset({
        name: name.trim(),
        dataSourceId: sourceId || null,
        fileFormat: 'geojson',
        originalFilePath: path,
        features: toRpcFeatures(checked.rows, boundaries.barangays),
      })
      onSubmitted({ name: name.trim(), count: checked.rows.length })
      dispatch({ type: 'clear' })
      setMeta({ name: null, sourceId: null })
      setSelectedId(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="draw" onSubmit={onSubmit}>
      {loadError && (
        <p className="notice notice--error" role="alert">
          {loadError}
        </p>
      )}
      <div className="draw__toolbar" role="toolbar" aria-label="Drawing tools">
        {drawing ? (
          <button type="button" className="btn btn-ghost" onClick={() => setDrawing(false)}>
            <X size={16} aria-hidden="true" /> Cancel drawing
          </button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={() => { setSelectedId(null); setDrawing(true) }} disabled={!boundaries}>
            <PenLine size={16} aria-hidden="true" /> Draw field
          </button>
        )}
        <button type="button" className="btn btn-ghost" onClick={() => setUndoSignal((n) => n + 1)} disabled={!drawing}>
          <Undo2 size={16} aria-hidden="true" /> Undo point
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setFinishSignal((n) => n + 1)} disabled={!drawing}>
          <Check size={16} aria-hidden="true" /> Finish
        </button>
        <span className="draw__hint" aria-live="polite">
          {drawing
            ? draftAreaHa != null
              ? `Area so far: ${formatHa(draftAreaHa)}`
              : 'Click the corners of the field. Click the first corner or press Finish to close it.'
            : selectedId
              ? 'Drag the corners of the selected field to adjust it.'
              : ''}
        </span>
      </div>

      <div className="draw__layout">
        <DrawMap
          boundaries={boundaries}
          fields={fields.map((f, i) => ({ id: f.id, geometry: f.geometry, hasError: !!rowFor(i)?.errors.length }))}
          selectedId={selectedId}
          drawing={drawing}
          undoSignal={undoSignal}
          finishSignal={finishSignal}
          onCreate={onCreate}
          onEdit={(id, geometry) => dispatch({ type: 'reshape', id, geometry, barangays: boundaries.barangays })}
          onSelect={setSelectedId}
          onDraftArea={setDraftAreaHa}
          onDrawEnd={() => setDrawing(false)}
        />

        <div className="draw__list">
          {fields.length === 0 && <p className="draw__empty">No fields yet. Press <strong>Draw field</strong> and click the corners of a plantation on the map.</p>}
          {fields.map((f, i) => {
            const row = rowFor(i)
            const label = `Field ${i + 1}`
            const set = (patch) => dispatch({ type: 'update', id: f.id, patch })
            return (
              <fieldset
                key={f.id}
                className={`draw-field${f.id === selectedId ? ' draw-field--selected' : ''}${row?.errors.length ? ' draw-field--error' : ''}`}
                aria-label={label}
                onFocus={() => setSelectedId(f.id)}
              >
                <legend>
                  {label} <span className="draw-field__area">{formatHa(areaHa({ type: 'Feature', properties: {}, geometry: f.geometry }))}</span>
                </legend>
                <label className="field">
                  <span>Barangay</span>
                  <select value={f.barangay} onChange={(e) => set({ barangay: e.target.value })}>
                    <option value="">— Choose barangay —</option>
                    {barangayNames.map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Date collected</span>
                  <input type="date" value={f.date_collected} onChange={(e) => set({ date_collected: e.target.value })} />
                </label>
                <label className="field">
                  <span>Plantation code</span>
                  <input value={f.plantation_code} placeholder="Optional" onChange={(e) => set({ plantation_code: e.target.value })} />
                </label>
                <label className="field">
                  <span>Variety</span>
                  <select value={f.variety} onChange={(e) => set({ variety: e.target.value })}>
                    <option value="">— Not recorded —</option>
                    {VARIETIES.map((v) => (
                      <option key={v.name} value={v.name}>{v.name}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Remarks</span>
                  <input value={f.remarks} placeholder="Optional" onChange={(e) => set({ remarks: e.target.value })} />
                </label>
                {row?.errors.length > 0 && (
                  <ul className="draw-field__errors">
                    {row.errors.map((m) => <li key={m}>{m}</li>)}
                  </ul>
                )}
                <button type="button" className="btn btn-ghost draw-field__delete" onClick={() => { dispatch({ type: 'remove', id: f.id }); if (selectedId === f.id) setSelectedId(null) }}>
                  <Trash2 size={16} aria-hidden="true" /> Delete field
                </button>
              </fieldset>
            )
          })}
        </div>
      </div>

      {fields.length > 0 && (
        <>
          <div className="upload__summary">
            <span>
              <strong>{fields.length}</strong> field{fields.length === 1 ? '' : 's'} ·{' '}
              <strong className={result?.errorCount ? 'text-error' : 'text-ok'}>{result?.errorCount ?? 0}</strong> with problems
            </span>
            {demo && <DemoDataBadge />}
          </div>
          <div className="upload__fields">
            <label className="field">
              <span>Dataset name</span>
              <input value={name} onChange={(e) => setMeta({ ...meta, name: e.target.value })} required />
            </label>
            <label className="field">
              <span>Data source</span>
              <select value={sourceId} onChange={(e) => setMeta({ ...meta, sourceId: e.target.value })}>
                <option value="">— Not specified —</option>
                {sources.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </label>
          </div>
          {demoMismatch && (
            <p className="upload__blocked">This is DEMO data. Choose the "Demonstration data" source so it stays labelled as demonstration data.</p>
          )}
          {result?.errorCount > 0 && <p className="upload__blocked">Fix the fields marked in red before submitting.</p>}
          {error && <p className="notice notice--error" role="alert">{error}</p>}
          <button type="submit" className="btn btn-primary" disabled={!canSubmit}>
            {busy ? 'Submitting…' : 'Submit for review'}
          </button>
        </>
      )}
    </form>
  )
}
