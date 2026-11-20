import { useEffect, useId, useRef, useState } from 'react'
import './RejectDialog.css'

/**
 * Edit the descriptive fields of a draft/rejected record. Geometry and barangay changes need a
 * corrected file upload instead (the database re-checks those on upload).
 * @param {{ record: { id: string, plantation_code: string, date_collected: string, remarks: string | null } | null,
 *           busy?: boolean, error?: string | null, onSave: (values: object) => void, onCancel: () => void }} props
 */
export default function EditPlantationDialog({ record, ...props }) {
  return record ? <EditBody key={record.id} record={record} {...props} /> : null
}

function EditBody({ record, busy = false, error = null, onSave, onCancel }) {
  const titleId = useId()
  const firstRef = useRef(null)
  const [code, setCode] = useState(record.plantation_code)
  const [date, setDate] = useState(record.date_collected ?? '')
  const [remarks, setRemarks] = useState(record.remarks ?? '')

  useEffect(() => {
    firstRef.current?.focus()
    const onKey = (e) => e.key === 'Escape' && onCancel()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onCancel])

  const valid = code.trim() !== '' && /^\d{4}-\d{2}-\d{2}$/.test(date)

  return (
    <div className="dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <form
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onSubmit={(e) => {
          e.preventDefault()
          if (valid) onSave({ plantationCode: code.trim(), dateCollected: date, remarks: remarks.trim() })
        }}
      >
        <h2 id={titleId}>Edit record {record.plantation_code}</h2>
        <label className="field">
          <span>Plantation code</span>
          <input ref={firstRef} value={code} onChange={(e) => setCode(e.target.value)} />
        </label>
        <label className="field">
          <span>Date collected</span>
          <input value={date} onChange={(e) => setDate(e.target.value)} placeholder="YYYY-MM-DD" inputMode="numeric" />
        </label>
        <label className="field">
          <span>Remarks</span>
          <textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} />
        </label>
        <p className="dialog__text">To change a polygon or its barangay, fix the file in QGIS and upload it again.</p>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <div className="dialog__actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={!valid || busy}>
            Save
          </button>
        </div>
      </form>
    </div>
  )
}
