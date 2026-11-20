// Pure request logic for the admin-create-user Edge Function (no Deno APIs, so Vitest can test it).
// index.ts supplies the real dependencies (Supabase clients).

export type Role = 'agriculturist' | 'admin'

export interface Deps {
  getCaller(jwt: string): Promise<{ id: string } | null>
  getRole(id: string): Promise<{ role: string | null; active: boolean } | null>
  createUser(input: { email: string; password: string; full_name: string }): Promise<{ id: string } | { error: string }>
  setProfile(id: string, values: { role: Role; must_change_password: true }): Promise<void>
  log(actorId: string, userId: string, role: Role): Promise<void>
}

export interface Result {
  status: number
  json: Record<string, unknown>
}

const ROLES: Role[] = ['agriculturist', 'admin']
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const fail = (status: number, error: string): Result => ({ status, json: { error } })

export async function handleCreateUser(req: { authorization: string | null; body: unknown }, deps: Deps): Promise<Result> {
  const jwt = req.authorization?.replace(/^Bearer\s+/i, '').trim()
  if (!jwt) return fail(401, 'Sign in first.')
  const caller = await deps.getCaller(jwt)
  if (!caller) return fail(401, 'Sign in first.')

  const callerRole = await deps.getRole(caller.id)
  if (!callerRole || callerRole.role !== 'admin' || !callerRole.active) {
    return fail(403, 'Only an administrator can create accounts.')
  }

  const b = (req.body ?? {}) as Record<string, unknown>
  const fullName = String(b.fullName ?? '').trim()
  const email = String(b.email ?? '').trim().toLowerCase()
  const role = String(b.role ?? '') as Role
  const password = String(b.password ?? '')

  if (!fullName) return fail(400, 'Full name is required.')
  if (!EMAIL_RE.test(email)) return fail(400, 'Enter a valid email address.')
  if (!ROLES.includes(role)) return fail(400, 'Role must be agriculturist or admin.')
  if (password.length < 8) return fail(400, 'Password must be at least 8 characters.')

  const created = await deps.createUser({ email, password, full_name: fullName })
  if ('error' in created) {
    if (/already (been )?registered|already exists/i.test(created.error)) {
      return fail(409, 'An account with this email already exists.')
    }
    return fail(500, created.error)
  }

  await deps.setProfile(created.id, { role, must_change_password: true })
  await deps.log(caller.id, created.id, role)
  return { status: 201, json: { id: created.id } }
}
