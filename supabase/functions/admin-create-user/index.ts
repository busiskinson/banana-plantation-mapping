// Edge Function: lets an active admin create a portal account with a temporary password.
// The secret service-role key is read from the function's environment on Supabase's servers;
// it never reaches the browser or the repository.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { handleCreateUser } from './handler.ts'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (request.method !== 'POST') return json(405, { error: 'Use POST.' })

  const url = Deno.env.get('SUPABASE_URL')!
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const authorization = request.headers.get('Authorization')
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })

  let body: unknown = null
  try {
    body = await request.json()
  } catch {
    return json(400, { error: 'The request body must be JSON.' })
  }

  const result = await handleCreateUser(
    { authorization, body },
    {
      async getCaller(jwt) {
        const asCaller = createClient(url, anonKey, { auth: { persistSession: false } })
        const { data, error } = await asCaller.auth.getUser(jwt)
        return error || !data.user ? null : { id: data.user.id }
      },
      async getRole(id) {
        const { data } = await admin.from('profiles').select('role, active').eq('id', id).maybeSingle()
        return data ?? null
      },
      async createUser({ email, password, full_name }) {
        const { data, error } = await admin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: { full_name },
        })
        return error || !data.user ? { error: error?.message ?? 'Could not create the account.' } : { id: data.user.id }
      },
      async setProfile(id, values) {
        const { error } = await admin.from('profiles').update(values).eq('id', id)
        if (error) throw new Error(error.message)
      },
      async log(actorId, userId, role) {
        await admin.from('activity_logs').insert({
          actor: actorId,
          action: 'user.created',
          entity_type: 'profile',
          entity_id: userId,
          details: { role },
        })
      },
    },
  )
  return json(result.status, result.json)
})
