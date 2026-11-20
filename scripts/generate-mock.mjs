// Generates DEMONSTRATION plantation polygons inside the official Guindulman barangays.
// These are synthetic shapes for showing how the system works. They are NOT real plantation locations.
// Usage: node scripts/generate-mock.mjs   (output is reproducible: fixed random seed)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { area, bbox, booleanPointInPolygon, booleanValid, booleanWithin, buffer, destination, point, polygon } from '@turf/turf'

const SEED = 20261119
const COUNT = 32
const MAX_PER_BARANGAY = 4
// Lombog always gets at least 2 areas (used in the demo); the rest are picked at random.
const FIRST = ['Lombog', 'Lombog']
// Banana varieties assigned at random to the sample polygons. Says nothing about where varieties grow.
const VARIETIES = ['Lakatan', 'Saba (Cardaba)', 'Latundan', 'Cavendish']
const SOURCE = 'Demonstration data – not an actual plantation'
const REMARKS = 'Illustrative polygon generated for system demonstration.'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = resolve(root, 'src/data/mock')
const barangays = JSON.parse(readFileSync(resolve(root, 'public/data/boundaries/guindulman_barangays.geojson'), 'utf8')).features

function mulberry32(a) {
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = mulberry32(SEED)
const between = (lo, hi) => lo + rand() * (hi - lo)
const uuid = () => {
  const h = () => Math.floor(rand() * 16).toString(16)
  const s = (n) => Array.from({ length: n }, h).join('')
  return `${s(8)}-${s(4)}-4${s(3)}-${'89ab'[Math.floor(rand() * 4)]}${s(3)}-${s(12)}`
}

function randomPointIn(poly) {
  const [minX, minY, maxX, maxY] = bbox(poly)
  for (let i = 0; i < 500; i++) {
    const p = point([between(minX, maxX), between(minY, maxY)])
    if (booleanPointInPolygon(p, poly)) return p
  }
  return null
}

/** Irregular 6–9 vertex polygon, radius 40–120 m, around a center point. */
function blob(center) {
  const n = 6 + Math.floor(rand() * 4)
  const base = between(40, 120)
  const start = rand() * 360
  const ring = []
  for (let i = 0; i < n; i++) {
    const bearing = start + (360 / n) * i + between(-12, 12)
    const r = base * between(0.7, 1.15)
    ring.push(destination(center, r / 1000, bearing, { units: 'kilometers' }).geometry.coordinates)
  }
  ring.push(ring[0])
  return polygon([ring])
}

const round = (x, dp) => Math.round(x * 10 ** dp) / 10 ** dp
const roundCoords = (geom) => ({
  type: geom.type,
  coordinates: geom.coordinates.map((ring) => ring.map(([x, y]) => [round(x, 6), round(y, 6)])),
})

const order = [...barangays].sort((a, b) => a.properties.name.localeCompare(b.properties.name))
const used = {}
const features = []
let guard = 0
const nextBarangay = () => {
  if (!FIRST.length) return order[Math.floor(rand() * order.length)]
  const name = FIRST.shift()
  return order.find((b) => b.properties.name === name)
}

while (features.length < COUNT && guard++ < COUNT * 20) {
  const b = nextBarangay()
  const name = b.properties.name
  if ((used[name] ?? 0) >= MAX_PER_BARANGAY) continue
  const inner = buffer(b, -0.15, { units: 'kilometers' })
  if (!inner) continue
  let made = null
  for (let attempt = 0; attempt < 50 && !made; attempt++) {
    const c = randomPointIn(inner)
    if (!c) break
    const candidate = blob(c)
    candidate.geometry = roundCoords(candidate.geometry)
    if (booleanValid(candidate) && booleanWithin(candidate, b)) made = candidate
  }
  if (!made) continue
  used[name] = (used[name] ?? 0) + 1
  const n = features.length + 1
  const month = 1 + Math.floor(rand() * 9)
  const day = 1 + Math.floor(rand() * 27)
  made.properties = {
    id: uuid(),
    plantation_code: `DEMO-${String(n).padStart(3, '0')}`,
    barangay: name,
    barangay_psgc: b.properties.psgc_code,
    area_ha: round(area(made) / 10000, 2),
    variety: VARIETIES[Math.floor(rand() * VARIETIES.length)],
    date_collected: `2026-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    status: 'MOCK',
    is_demo: true,
    source: SOURCE,
    remarks: REMARKS,
  }
  features.push(made)
}

if (features.length !== COUNT) throw new Error(`Only generated ${features.length}/${COUNT} polygons`)

const records = features.map((f) => ({ ...f.properties }))
const byBarangay = {}
for (const r of records) {
  byBarangay[r.barangay] ??= { barangay: r.barangay, area_ha: 0, record_count: 0 }
  byBarangay[r.barangay].area_ha += r.area_ha
  byBarangay[r.barangay].record_count += 1
}
const stats = {
  is_demo: true,
  note: 'Demonstration statistics computed from sample polygons. Not actual municipal data.',
  total_area_ha: round(records.reduce((s, r) => s + r.area_ha, 0), 2),
  record_count: records.length,
  barangay_count: Object.keys(byBarangay).length,
  by_barangay: Object.values(byBarangay)
    .map((b) => ({ ...b, area_ha: round(b.area_ha, 2) }))
    .sort((a, b) => b.area_ha - a.area_ha),
  generated_at: '2026-11-19',
}

mkdirSync(outDir, { recursive: true })
writeFileSync(resolve(outDir, 'plantations.geojson'), JSON.stringify({ type: 'FeatureCollection', features }, null, 1))
writeFileSync(resolve(outDir, 'plantation-records.json'), JSON.stringify(records, null, 2))
writeFileSync(resolve(outDir, 'dashboard-statistics.json'), JSON.stringify(stats, null, 2))
console.log(`Generated ${features.length} demonstration polygons across ${stats.barangay_count} barangays (${stats.total_area_ha} ha total, illustrative).`)
