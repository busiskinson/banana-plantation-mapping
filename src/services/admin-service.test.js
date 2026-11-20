import { expect, test, vi } from 'vitest'
import { createUser, listUsers, setUserActive, setUserRole } from './admin-service.js'
import { fakeSupabase } from '../test/fakeSupabase.js'

function withFunctions(client, impl) {
  client.functions = { invoke: vi.fn(impl) }
  return client
}

test('createUser calls the Edge Function and returns the new id', async () => {
  const client = withFunctions(fakeSupabase(), async () => ({ data: { id: 'new-1' }, error: null }))
  const id = await createUser({ fullName: 'Ana', email: 'ana@x.test', role: 'agriculturist', password: 'temp-pass-1' }, client)
  expect(id).toBe('new-1')
  expect(client.functions.invoke).toHaveBeenCalledWith('admin-create-user', {
    body: { fullName: 'Ana', email: 'ana@x.test', role: 'agriculturist', password: 'temp-pass-1' },
  })
})

test('a function error shows the server message (e.g. 409 duplicate email)', async () => {
  const response = new Response(JSON.stringify({ error: 'An account with this email already exists.' }), { status: 409 })
  const client = withFunctions(fakeSupabase(), async () => ({ data: null, error: { message: 'Edge Function returned a non-2xx status code', context: response } }))
  await expect(createUser({ fullName: 'Ana', email: 'ana@x.test', role: 'agriculturist', password: 'temp-pass-1' }, client)).rejects.toThrow(
    'An account with this email already exists.',
  )
})

test('user admin RPCs are called with the right parameters', async () => {
  const client = fakeSupabase({ rpc: { list_users: { data: [{ id: 'u1', email: 'a@x.test' }] } } })
  expect(await listUsers(client)).toEqual([{ id: 'u1', email: 'a@x.test' }])
  await setUserRole('u2', 'admin', client)
  await setUserActive('u2', false, client)
  expect(client.calls.rpc.slice(1)).toEqual([
    ['set_user_role', { p_user: 'u2', p_role: 'admin' }],
    ['set_user_active', { p_user: 'u2', p_active: false }],
  ])
})
