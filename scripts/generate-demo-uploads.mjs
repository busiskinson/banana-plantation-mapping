// Writes sample upload files to public/demo-uploads/ for demonstrating the upload workflow.
// Every feature is marked "DEMO upload file – not actual data". Output is reproducible (fixed seed).
// Usage: node scripts/generate-demo-uploads.mjs
import { existsSync, mkdirSync, readFileSync, writeFileSync as fsWriteFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { bbox, booleanPointInPolygon, booleanWithin, buffer, destination, point, polygon } from '@turf/turf'
import wellknown from 'wellknown'
import JSZip from 'jszip'
import shpwrite from '@mapbox/shp-write'

// Only rewrite a file when its content changed: keeps git clean and works while a file is open
// elsewhere (e.g. the CSV in Excel locks it on Windows).
const skipped = []
function writeFileSync(path, data) {
  const next = Buffer.isBuffer(data) ? data : Buffer.from(data)
  if (existsSync(path) && readFileSync(path).equals(next)) return
  try {
    fsWriteFileSync(path, next)
  } catch (err) {
    // A file open in another program (e.g. Excel) is locked on Windows: skip it, keep going.
    if (err.code !== 'EBUSY' && err.code !== 'EPERM') throw err
    skipped.push(path)
  }
}

const SEED = 20261120
const REMARKS = 'DEMO upload file – not actual data'
// Fixed banana variety per demo code, so demo uploads are coloured on the map (illustrative only).
const DEMO_VARIETY = {
  'DEMO-U01': 'Lakatan', 'DEMO-U02': 'Saba (Cardaba)', 'DEMO-U03': 'Latundan',
  'DEMO-B01': 'Cavendish', 'DEMO-B02': 'Lakatan', 'DEMO-B03': 'Saba (Cardaba)', 'DEMO-B04': 'Latundan',
}
const PICK = ['Casbu', 'Lombog', 'Guio-ang']

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = resolve(root, 'public/demo-uploads')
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
const r6 = (x) => Math.round(x * 1e6) / 1e6

function blobIn(brgy) {
  const inner = buffer(brgy, -0.2, { units: 'kilometers' })
  const [minX, minY, maxX, maxY] = bbox(inner)
  for (let attempt = 0; attempt < 500; attempt++) {
    const c = point([between(minX, maxX), between(minY, maxY)])
    if (!booleanPointInPolygon(c, inner)) continue
    const n = 7
    const base = between(50, 90)
    const ring = []
    for (let i = 0; i < n; i++) {
      const p = destination(c, (base * between(0.8, 1.1)) / 1000, (360 / n) * i, { units: 'kilometers' })
      ring.push(p.geometry.coordinates.map(r6))
    }
    ring.push(ring[0])
    const poly = polygon([ring])
    if (booleanWithin(poly, brgy)) return poly.geometry
  }
  throw new Error(`Could not place a polygon in ${brgy.properties.name}`)
}

const features = PICK.map((name, i) => {
  const brgy = barangays.find((b) => b.properties.name === name)
  return {
    type: 'Feature',
    properties: {
      plantation_code: `DEMO-U0${i + 1}`,
      barangay: name,
      date_collected: `2026-0${i + 4}-1${i}`,
      variety: DEMO_VARIETY[`DEMO-U0${i + 1}`],
      remarks: REMARKS,
    },
    geometry: blobIn(brgy),
  }
})
const fc = { type: 'FeatureCollection', features }

mkdirSync(outDir, { recursive: true })

// GeoJSON
writeFileSync(resolve(outDir, 'demo-plantations.geojson'), JSON.stringify(fc, null, 1))

// CSV with WKT polygons
const csvRows = [
  'plantation_code,barangay,date_collected,variety,remarks,wkt',
  ...features.map((f) => {
    const p = f.properties
    return [p.plantation_code, p.barangay, p.date_collected, `"${p.variety}"`, `"${p.remarks}"`, `"${wellknown.stringify(f.geometry)}"`].join(',')
  }),
]
writeFileSync(resolve(outDir, 'demo-plantations.csv'), csvRows.join('\n') + '\n')

// KML (+ KMZ)
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
const placemark = (f) => `  <Placemark>
    <name>${esc(f.properties.plantation_code)}</name>
    <ExtendedData>
${Object.entries(f.properties).map(([k, v]) => `      <Data name="${k}"><value>${esc(v)}</value></Data>`).join('\n')}
    </ExtendedData>
    <Polygon><outerBoundaryIs><LinearRing><coordinates>
      ${f.geometry.coordinates[0].map(([x, y]) => `${x},${y},0`).join(' ')}
    </coordinates></LinearRing></outerBoundaryIs></Polygon>
  </Placemark>`
const kmlText = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
<Document>
  <name>DEMO plantations (not actual data)</name>
${features.map(placemark).join('\n')}
</Document>
</kml>
`
writeFileSync(resolve(outDir, 'demo-plantations.kml'), kmlText)
const kmz = new JSZip()
kmz.file('doc.kml', kmlText)
writeFileSync(resolve(outDir, 'demo-plantations.kmz'), await kmz.generateAsync({ type: 'nodebuffer' }))

// Zipped Shapefile (DBF truncates names to 10 chars: date_colle, plantation)
const shpBuf = await shpwrite.zip(fc, { outputType: 'nodebuffer', compression: 'DEFLATE', types: { polygon: 'demo_plantations' } })
writeFileSync(resolve(outDir, 'demo-plantations-shp.zip'), shpBuf)

// Deliberately invalid file: one polygon in the sea, one missing date, one valid
const invalid = {
  type: 'FeatureCollection',
  features: [
    features[0],
    {
      type: 'Feature',
      properties: { plantation_code: 'DEMO-X01', barangay: 'Guio-ang', date_collected: '2026-05-01', remarks: REMARKS },
      geometry: { type: 'Polygon', coordinates: [[[124.6, 9.7], [124.601, 9.7], [124.601, 9.701], [124.6, 9.701], [124.6, 9.7]]] },
    },
    { ...features[1], properties: { ...features[1].properties, plantation_code: 'DEMO-X02', date_collected: '' } },
  ],
}
writeFileSync(resolve(outDir, 'demo-invalid.geojson'), JSON.stringify(invalid, null, 1))

// Second batch (different barangays and codes), generated after the files above so they stay unchanged.
const PICK2 = ['Basdio', 'Bulawan', 'Trinidad', 'Canhaway']
const batch2 = {
  type: 'FeatureCollection',
  features: PICK2.map((name, i) => ({
    type: 'Feature',
    properties: {
      plantation_code: `DEMO-B0${i + 1}`,
      barangay: name,
      date_collected: `2026-0${i + 6}-2${i}`,
      variety: DEMO_VARIETY[`DEMO-B0${i + 1}`],
      remarks: REMARKS,
    },
    geometry: blobIn(barangays.find((b) => b.properties.name === name)),
  })),
}
writeFileSync(resolve(outDir, 'demo-plantations-batch2.geojson'), JSON.stringify(batch2, null, 1))

// Template for drawing real plantations in geojson.io: one example shape with every property the
// portal reads. Its remarks say DEMO, so uploading it unedited keeps it labelled as demo data.
const template = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {
        plantation_code: 'EXAMPLE-001',
        barangay: 'Lombog',
        date_collected: '2026-11-21',
        variety: 'Lakatan',
        remarks: 'DEMO example – replace this shape and these details with your own',
      },
      geometry: blobIn(barangays.find((b) => b.properties.name === 'Lombog')),
    },
  ],
}
writeFileSync(resolve(outDir, 'geojson-io-template.geojson'), JSON.stringify(template, null, 2))

writeFileSync(
  resolve(outDir, 'README.txt'),
  `DEMO upload files — NOT actual plantation data.
Use these to demonstrate the upload workflow in the portal. Choose the "Demonstration data"
source when uploading so they stay flagged as demo data.

demo-plantations.geojson / .csv / .kml / .kmz / -shp.zip  — 3 valid sample polygons, same content
demo-invalid.geojson — 1 valid, 1 outside Guindulman, 1 missing date (shows error messages)
demo-plantations-batch2.geojson — 4 more valid sample polygons (Basdio, Bulawan, Trinidad, Canhaway)
geojson-io-template.geojson — starting file for drawing plantations in geojson.io (see README)

Regenerate: node scripts/generate-demo-uploads.mjs
`,
)
console.log(`Wrote 8 demo upload files to ${outDir}`)
if (skipped.length) {
  console.warn(`Skipped (open in another program — close it and run again): ${skipped.join(', ')}`)
  process.exitCode = 1
}
