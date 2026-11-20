import { createClient } from '@supabase/supabase-js'

let client = null

/**
 * The browser Supabase client, using the PUBLISHABLE key only (never the service-role key).
 * Returns null when .env.local has no Supabase settings, so mock mode never needs them.
 * @returns {import('@supabase/supabase-js').SupabaseClient | null}
 */
export function getSupabase() {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY
  if (!url || !key || url.includes('YOUR-PROJECT') || key === 'your-anon-key') return null
  client ??= createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } })
  return client
}
