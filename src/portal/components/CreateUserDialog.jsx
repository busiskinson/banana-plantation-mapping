import { useEffect, useId, useRef, useState } from 'react'
import { createUser } from '../../services/admin-service.js'
import './RejectDialog.css'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'

/** 12 random characters without look-alikes (0/O, 1/l/I). */
function generatePassword(length = 12) {
  const bytes = new Uint32Array(length)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => CHARS[b % CHARS.length]).join('')
}

/**
 * Admin form for a new portal account with a temporary password (created by the admin-create-user Edge Function).
 * @param {{ open: boolean, onClose: () => void, onCreated: () => void }} props
 */
export default function CreateUserDialog({ open, onClose, onCreated }) {
  const titleId = useId()
  const firstRef = useRef(null)
  const [form, setForm] = useState({ fullName: '', email: '', role: 'agriculturist', password: '' })
  const [error, setError] = useState(null)
  const [done, setDone] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return undefined
    firstRef.current?.focus()
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const validate = () => {
    if (!form.fullName.trim()) return 'Full name is required.'
    if (!EMAIL_RE.test(form.email.trim())) return 'Enter a valid email address.'
    if (form.password.length < 8) return 'Password must be at least 8 characters.'
    return null
  }

  const submit = async (e) => {
    e.preventDefault()
    const problem = validate()
    if (problem) return setError(problem)
    setBusy(true)
    setError(null)
    try {
      await createUser({ fullName: form.fullName.trim(), email: form.email.trim(), role: form.role, password: form.password })
      setDone(form.email.trim())
      onCreated()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} onSubmit={submit} noValidate>
        <h2 id={titleId}>New account</h2>
        {done ? (
          <>
            <p className="form-ok" role="status">
              Account created. Give {done} the temporary password; they must change it at first sign-in.
            </p>
            <div className="dialog__actions">
              <button type="button" className="btn btn-primary" onClick={onClose}>
                Done
              </button>
            </div>
          </>
        ) : (
          <>
            <label className="field">
              <span>Full name</span>
              <input ref={firstRef} value={form.fullName} onChange={set('fullName')} autoComplete="off" />
            </label>
            <label className="field">
              <span>Email</span>
              <input type="email" value={form.email} onChange={set('email')} autoComplete="off" />
            </label>
            <label className="field">
              <span>Role</span>
              <select value={form.role} onChange={set('role')}>
                <option value="agriculturist">Municipal Agriculturist</option>
                <option value="admin">System Administrator</option>
              </select>
            </label>
            <div className="field">
              <label htmlFor={`${titleId}-pw`}>Temporary password</label>
              <div className="pw-row">
                <input id={`${titleId}-pw`} type="text" value={form.password} onChange={set('password')} autoComplete="off" spellCheck={false} />
                <button type="button" className="btn btn-ghost" onClick={() => setForm((f) => ({ ...f, password: generatePassword() }))}>
                  Generate
                </button>
              </div>
            </div>
            <p className="dialog__text">The person signs in with this password and must change it straight away.</p>
            {error && (
              <p className="field-error" role="alert">
                {error}
              </p>
            )}
            <div className="dialog__actions">
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? 'Creating…' : 'Create account'}
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  )
}
