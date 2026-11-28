import { useCallback, useEffect, useState } from 'react'
import { UserPlus } from 'lucide-react'
import useAuth from '../../../auth/useAuth.js'
import { listUsers, setUserActive, setUserRole } from '../../../services/admin-service.js'
import CreateUserDialog from '../../components/CreateUserDialog.jsx'
import LoadingBlock from '../../../components/LoadingBlock.jsx'
import './UsersPage.css'

const fmt = (iso) => (iso ? new Date(iso).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' }) : 'Never')

export default function UsersPage() {
  const { user } = useAuth()
  const [users, setUsers] = useState(null)
  const [error, setError] = useState(null)
  const [creating, setCreating] = useState(false)

  const load = useCallback(() => listUsers().then(setUsers, (e) => setError(e.message)), [])

  useEffect(() => {
    let alive = true
    listUsers().then(
      (u) => alive && setUsers(u),
      (e) => alive && setError(e.message),
    )
    return () => {
      alive = false
    }
  }, [])

  const act = async (fn) => {
    setError(null)
    try {
      await fn()
      await load()
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <section>
      <div className="users__head">
        <div>
          <h1 className="portal-page__title">Users</h1>
          <p className="portal-page__lead">Create accounts, assign roles, and turn access on or off.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
          <UserPlus size={16} aria-hidden="true" /> New account
        </button>
      </div>

      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
      {!users && !error && <LoadingBlock rows={4} />}

      {users && (
        <div className="table-wrap">
          <table className="data-table">
            <caption className="visually-hidden">Portal accounts</caption>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Email</th>
                <th scope="col">Role</th>
                <th scope="col">Active</th>
                <th scope="col">Last sign-in</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const self = u.id === user?.id
                const name = u.full_name || u.email
                return (
                  <tr key={u.id}>
                    <td>
                      {name}
                      {u.must_change_password && <span className="tag">Must change password</span>}
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <select
                        aria-label={`Role for ${name}`}
                        value={u.role ?? ''}
                        disabled={self}
                        title={self ? "You can't change your own access." : undefined}
                        onChange={(e) => act(() => setUserRole(u.id, e.target.value || null))}
                      >
                        <option value="">No access</option>
                        <option value="agriculturist">Municipal Agriculturist</option>
                        <option value="admin">System Administrator</option>
                      </select>
                    </td>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={`Active: ${name}`}
                        checked={u.active}
                        disabled={self}
                        title={self ? "You can't change your own access." : undefined}
                        onChange={(e) => act(() => setUserActive(u.id, e.target.checked))}
                      />
                    </td>
                    <td>{fmt(u.last_sign_in_at)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <CreateUserDialog open={creating} onClose={() => setCreating(false)} onCreated={load} />
    </section>
  )
}
