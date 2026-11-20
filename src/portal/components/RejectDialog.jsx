import { useEffect, useId, useRef, useState } from 'react'
import './RejectDialog.css'

/**
 * Asks for the reason before a rejection. (The database refuses blank reasons too.)
 * @param {{ open: boolean, datasetName: string, busy?: boolean, onConfirm: (reason: string) => void, onCancel: () => void }} props
 */
export default function RejectDialog({ open, ...props }) {
  // The body mounts fresh each time the dialog opens, so a previous reason never carries over.
  return open ? <RejectDialogBody {...props} /> : null
}

function RejectDialogBody({ datasetName, busy = false, onConfirm, onCancel }) {
  const [reason, setReason] = useState('')
  const titleId = useId()
  const fieldRef = useRef(null)

  useEffect(() => {
    fieldRef.current?.focus()
    const onKey = (e) => e.key === 'Escape' && onCancel()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onCancel])

  const trimmed = reason.trim()

  return (
    <div className="dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <h2 id={titleId}>Reject “{datasetName}”</h2>
        <p className="dialog__text">The uploader will see this reason and can submit a corrected file.</p>
        <label className="field">
          <span>Reason for rejection</span>
          <textarea ref={fieldRef} value={reason} onChange={(e) => setReason(e.target.value)} required />
        </label>
        <div className="dialog__actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" disabled={!trimmed || busy} onClick={() => onConfirm(trimmed)}>
            Confirm rejection
          </button>
        </div>
      </div>
    </div>
  )
}
