import { varietyColor, varietyLabel } from '../map/varieties.js'

const round2 = (n) => Math.round(n * 100) / 100

/**
 * Totals of plantation areas (count and hectares) by variety and by barangay, from the features'
 * own properties only (`variety`, `barangay`, `area_ha`). Lists are sorted by area, largest first.
 * @param {Array<{ properties: { variety?: string, barangay?: string, area_ha?: number, is_demo?: boolean } }>} features
 */
export function summarize(features) {
  const byVariety = new Map()
  const byBarangay = new Map()
  let ha = 0
  let missingArea = 0
  for (const { properties: p } of features) {
    const known = p.area_ha != null && Number.isFinite(Number(p.area_ha))
    if (!known) missingArea += 1
    const area = known ? Number(p.area_ha) : 0
    ha += area
    const v = varietyLabel(p.variety)
    const vr = byVariety.get(v) ?? { name: v, color: varietyColor(p.variety), count: 0, ha: 0 }
    vr.count += 1
    vr.ha += area
    byVariety.set(v, vr)
    const b = (typeof p.barangay === 'string' && p.barangay.trim()) || 'Barangay not recorded'
    const br = byBarangay.get(b) ?? { name: b, count: 0, ha: 0 }
    br.count += 1
    br.ha += area
    byBarangay.set(b, br)
  }
  const sorted = (m) => [...m.values()].map((r) => ({ ...r, ha: round2(r.ha) })).sort((a, b) => b.ha - a.ha || a.name.localeCompare(b.name))
  return {
    total: { count: features.length, ha: round2(ha) },
    byVariety: sorted(byVariety),
    byBarangay: sorted(byBarangay),
    isDemo: features.some((f) => f.properties.is_demo),
    missingArea,
  }
}
