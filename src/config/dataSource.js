// Central switch between demonstration data and the Supabase backend.
// Set VITE_DATA_MODE in .env.local: "mock" (default) or "supabase".
const MODES = ['mock', 'supabase']

/** @returns {'mock' | 'supabase'} */
export function getDataMode() {
  const raw = (import.meta.env.VITE_DATA_MODE ?? '').trim()
  if (raw === '') return 'mock'
  if (!MODES.includes(raw)) throw new Error('VITE_DATA_MODE must be "mock" or "supabase"')
  return raw
}
