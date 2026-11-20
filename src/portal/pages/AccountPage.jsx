import { useState } from 'react'
import { KeyRound } from 'lucide-react'
import useAuth from '../../auth/useAuth.js'
import { changePassword, clearPasswordChangeFlag, updateMyName } from '../../services/portal-service.js'
import './AccountPage.css'

const ROLE_LABEL = { agriculturist: 'Municipal Agriculturist', admin: 'System Administrator' }

export default function AccountPage() {
  const { user, profile, refreshProfile } = useAuth()
  const [name, setName] = useState(profile?.full_name ?? '')
  const [nameMsg, setNameMsg] = useState(null)
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [pwMsg, setPwMsg] = useState(null) // { kind: 'error' | 'ok', text }
  const [busy, setBusy] = useState(false)

  const saveName = async (e) => {
    e.preventDefault()
    if (!name.trim()) return setNameMsg({ kind: 'error', text: 'Name cannot be empty.' })
    setBusy(true)
    try {
      await updateMyName(name)
      await refreshProfile?.()
      setNameMsg({ kind: 'ok', text: 'Name saved.' })
    } catch (err) {
      setNameMsg({ kind: 'error', text: err.message })
    } finally {
      setBusy(false)
    }
  }

  const savePassword = async (e) => {
    e.preventDefault()
    if (pw.length < 8) return setPwMsg({ kind: 'error', text: 'Password must be at least 8 characters.' })
    if (pw !== pw2) return setPwMsg({ kind: 'error', text: 'Passwords do not match.' })
    setBusy(true)
    try {
      await changePassword(pw)
      await clearPasswordChangeFlag()
      await refreshProfile?.()
      setPw('')
      setPw2('')
      setPwMsg({ kind: 'ok', text: 'Password updated.' })
    } catch (err) {
      setPwMsg({ kind: 'error', text: err.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="account">
      <h1 className="portal-page__title">Account Settings</h1>
      <p className="portal-page__lead">
        Signed in as <strong>{user?.email}</strong> · {ROLE_LABEL[profile?.role] ?? 'No role'}
      </p>

      {profile?.must_change_password && (
        <p className="notice notice--warn" role="alert">
          <KeyRound size={16} aria-hidden="true" /> Please set a new password before continuing.
        </p>
      )}

      <div className="account__grid">
        <form className="account__card" onSubmit={savePassword}>
          <h2>Password</h2>
          <label className="field">
            <span>New password</span>
            <input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
          </label>
          <label className="field">
            <span>Confirm new password</span>
            <input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
          </label>
          <p className="account__hint">At least 8 characters.</p>
          {pwMsg && <p className={pwMsg.kind === 'ok' ? 'form-ok' : 'field-error'}>{pwMsg.text}</p>}
          <button type="submit" className="btn btn-primary" disabled={busy}>
            Change password
          </button>
        </form>

        <form className="account__card" onSubmit={saveName}>
          <h2>Profile</h2>
          <label className="field">
            <span>Display name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </label>
          {nameMsg && <p className={nameMsg.kind === 'ok' ? 'form-ok' : 'field-error'}>{nameMsg.text}</p>}
          <button type="submit" className="btn btn-ghost" disabled={busy}>
            Save name
          </button>
        </form>
      </div>
    </section>
  )
}
