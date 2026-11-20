// Supabase adapter: same interface and shapes as the mock adapter (see data-source-service.js).
import { getSupabase } from '../../lib/supabase.js'
import { mockAdapter } from './mock-adapter.js'

export const NOT_CONFIGURED = 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.'

const round2 = (n) => Math.round(n * 100) / 100

function rowToFeature({ geojson, ...props }) {
  return { type: 'Feature', properties: { ...props, area_ha: Number(props.area_ha) }, geometry: geojson }
}

/** @param {() => import('@supabase/supabase-js').SupabaseClient | null} getClient */
export function createSupabaseAdapter(getClient = getSupabase) {
  const client = () => {
    const c = getClient()
    if (!c) throw new Error(NOT_CONFIGURED)
    return c
  }

  async function publicRows() {
    // Page through results: the API silently stops at 1000 rows otherwise.
    const c = client()
    const rows = []
    for (let from = 0; ; from += 1000) {
      const { data, error } = await c.from('public_plantations').select('*').order('id').range(from, from + 999)
      if (error) throw new Error(error.message)
      rows.push(...(data ?? []))
      if (!data || data.length < 1000) return rows
    }
  }

  return {
    // Official boundaries are identical in both modes, so they stay as static files.
    getBoundaries: () => mockAdapter.getBoundaries(),

    async getPublicPlantations() {
      return { type: 'FeatureCollection', features: (await publicRows()).map(rowToFeature) }
    },

    async getSummaryStats() {
      const rows = await publicRows()
      const byBarangay = {}
      for (const r of rows) {
        byBarangay[r.barangay] ??= { barangay: r.barangay, area_ha: 0, record_count: 0 }
        byBarangay[r.barangay].area_ha += Number(r.area_ha)
        byBarangay[r.barangay].record_count += 1
      }
      return {
        is_demo: rows.some((r) => r.is_demo),
        total_area_ha: round2(rows.reduce((s, r) => s + Number(r.area_ha), 0)),
        record_count: rows.length,
        barangay_count: Object.keys(byBarangay).length,
        by_barangay: Object.values(byBarangay)
          .map((b) => ({ ...b, area_ha: round2(b.area_ha) }))
          .sort((a, b) => b.area_ha - a.area_ha),
      }
    },
  }
}

export const supabaseAdapter = createSupabaseAdapter()
