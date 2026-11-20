// Administrator operations. Every rule is enforced server-side (role-checked RPCs and the
// admin-create-user Edge Function); these helpers only shape requests and surface messages.
import { getSupabase } from '../lib/supabase.js'
import { NOT_CONFIGURED } from './adapters/supabase-adapter.js'

function need(client) {
  if (!client) throw new Error(NOT_CONFIGURED)
  return client
}

async function run(promise) {
  const { data, error } = await promise
  if (error) throw new Error(error.message)
  return data
}

/** Reads `{ error }` from a failed Edge Function response, falling back to the generic message. */
async function functionErrorMessage(error) {
  try {
    const body = await error.context?.json?.()
    if (body?.error) return body.error
  } catch {
    // body was not JSON
  }
  return error.message
}

/** @returns {Promise<string>} the new user's id */
export async function createUser({ fullName, email, role, password }, client = getSupabase()) {
  const { data, error } = await need(client).functions.invoke('admin-create-user', {
    body: { fullName, email, role, password },
  })
  if (error) throw new Error(await functionErrorMessage(error))
  return data.id
}

export function listUsers(client = getSupabase()) {
  return run(need(client).rpc('list_users'))
}

export function setUserRole(id, role, client = getSupabase()) {
  return run(need(client).rpc('set_user_role', { p_user: id, p_role: role }))
}

export function setUserActive(id, active, client = getSupabase()) {
  return run(need(client).rpc('set_user_active', { p_user: id, p_active: active }))
}
