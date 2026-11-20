/** Banana varieties shown on the map, each with a fixed colour (kept clear of the gold boundary colour). */
export const VARIETIES = [
  { name: 'Lakatan', color: '#7FA650' },
  { name: 'Saba (Cardaba)', color: '#F08A4B' },
  { name: 'Latundan', color: '#E86FA8' },
  { name: 'Cavendish', color: '#5DADE2' },
]

/** Used when a plantation has no (or an unknown) variety, e.g. database records without one. */
export const NOT_RECORDED = { name: 'Not recorded', color: '#9AA0A6' }

const find = (name) => VARIETIES.find((v) => v.name === name)

export const varietyColor = (name) => (find(name) ?? NOT_RECORDED).color
export const varietyLabel = (name) => (find(name) ?? NOT_RECORDED).name

/** MapLibre expression: colour a plantation feature by its `variety` property. */
export const varietyColorExpression = () => [
  'match',
  ['coalesce', ['get', 'variety'], ''],
  ...VARIETIES.flatMap((v) => [v.name, v.color]),
  NOT_RECORDED.color,
]

/** "1 plantation area" / "3 plantation areas"; empty for none. */
export function areaCountText(n) {
  if (!n) return ''
  return n === 1 ? '1 plantation area' : `${n} plantation areas`
}

/** Number of plantation features per barangay PSGC code. */
export function countByBarangay(features) {
  const counts = {}
  for (const f of features) {
    const key = f.properties.barangay_psgc
    counts[key] = (counts[key] ?? 0) + 1
  }
  return counts
}
