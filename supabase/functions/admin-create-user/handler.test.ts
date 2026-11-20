import { describe, expect, test, vi } from 'vitest'
import { handleCreateUser } from './handler.ts'

const ADMIN = { id: 'admin-1' }

function deps(over: Record<string, unknown> = {}) {
  return {
    getCaller: vi.fn(async () => ADMIN),
    getRole: vi.fn(async () => ({ role: 'admin', active: true })),
    createUser: vi.fn(async () => ({ id: 'new-1' })),
    setProfile: vi.fn(async () => {}),
    log: vi.fn(async () => {}),
    ...over,
  }
}
const body = { fullName: 'Ana Cruz', email: '  Ana.Cruz@Example.TEST ', role: 'agriculturist', password: 'temp-pass-123' }
const req = (b: unknown = body, authorization: string | null = 'Bearer jwt') => ({ authorization, body: b })

describe('handleCreateUser', () => {
  test('401 without a valid sign-in', async () => {
    expect((await handleCreateUser(req(body, null), deps())).status).toBe(401)
    expect((await handleCreateUser(req(), deps({ getCaller: vi.fn(async () => null) }))).status).toBe(401)
  })

  test('403 for anyone who is not an active admin', async () => {
    const asAgri = await handleCreateUser(req(), deps({ getRole: vi.fn(async () => ({ role: 'agriculturist', active: true })) }))
    expect(asAgri).toEqual({ status: 403, json: { error: 'Only an administrator can create accounts.' } })
    const inactive = await handleCreateUser(req(), deps({ getRole: vi.fn(async () => ({ role: 'admin', active: false })) }))
    expect(inactive.status).toBe(403)
  })

  test.each([
    [{ ...body, fullName: '  ' }, 'Full name is required.'],
    [{ ...body, email: 'not-an-email' }, 'Enter a valid email address.'],
    [{ ...body, role: 'superuser' }, 'Role must be agriculturist or admin.'],
    [{ ...body, password: 'short' }, 'Password must be at least 8 characters.'],
  ])('400 with a clear message for bad input', async (b, message) => {
    expect(await handleCreateUser(req(b), deps())).toEqual({ status: 400, json: { error: message } })
  })

  test('409 when the email is already registered', async () => {
    const d = deps({ createUser: vi.fn(async () => ({ error: 'A user with this email address has already been registered' })) })
    expect(await handleCreateUser(req(), d)).toEqual({ status: 409, json: { error: 'An account with this email already exists.' } })
  })

  test('201: creates a confirmed user, forces a password change, and logs it', async () => {
    const d = deps()
    const res = await handleCreateUser(req(), d)
    expect(res).toEqual({ status: 201, json: { id: 'new-1' } })
    expect(d.createUser).toHaveBeenCalledWith({ email: 'ana.cruz@example.test', password: 'temp-pass-123', full_name: 'Ana Cruz' })
    expect(d.setProfile).toHaveBeenCalledWith('new-1', { role: 'agriculturist', must_change_password: true })
    expect(d.log).toHaveBeenCalledWith('admin-1', 'new-1', 'agriculturist')
  })

  test('other creation errors are 500 with the message', async () => {
    const d = deps({ createUser: vi.fn(async () => ({ error: 'Database unavailable' })) })
    expect(await handleCreateUser(req(), d)).toEqual({ status: 500, json: { error: 'Database unavailable' } })
  })
})
