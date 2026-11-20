// One-time extraction of Guindulman (Bohol) boundaries from the HDX COD-AB Philippines shapefile zip.
// Usage:  node scripts/extract-boundaries.mjs <path-to-phl_admin_boundaries.shp.zip>
// Source: https://data.humdata.org/dataset/cod-ab-phl  (NAMRIA / PSA, CC BY-IGO)
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import yauzl from 'yauzl'
import * as shapefile from 'shapefile'
import { simplify, featureCollection } from '@turf/turf'

const SOURCE = 'NAMRIA / PSA via OCHA HDX (CC BY-IGO)'
const MUNICIPALITY = 'guindulman'
const PROVINCE = 'bohol'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = resolve(root, 'public/data/boundaries')

const zipPath = process.argv[2]
if (!zipPath) {
  console.error('Usage: node scripts/extract-boundaries.mjs <path-to-zip>')
  process.exit(1)
}

/** Read the listed zip entries fully into memory (only the small-ish ADM3/ADM4 parts we need). */
function readEntries(path, wanted) {
  return new Promise((ok, fail) => {
    const out = {}
    yauzl.open(path, { lazyEntries: true }, (err, zip) => {
      if (err) return fail(err)
      zip.on('entry', (entry) => {
        if (!wanted(entry.fileName)) return zip.readEntry()
        zip.openReadStream(entry, (e, stream) => {
          if (e) return fail(e)
          const chunks = []
          stream.on('data', (c) => chunks.push(c))
          stream.on('end', () => {
            out[entry.fileName] = Buffer.concat(chunks)
            zip.readEntry()
          })
        })
      })
      zip.on('end', () => ok(out))
      zip.readEntry()
    })
  })
}

function listEntries(path) {
  return new Promise((ok, fail) => {
    const names = []
    yauzl.open(path, { lazyEntries: true }, (err, zip) => {
      if (err) return fail(err)
      zip.on('entry', (e) => { names.push(e.fileName); zip.readEntry() })
      zip.on('end', () => ok(names))
      zip.readEntry()
    })
  })
}

/** Find a property key by regex, e.g. /^adm3_(en|name)$/i. */
function key(props, re, label) {
  const k = Object.keys(props).find((p) => re.test(p))
  if (!k) throw new Error(`No ${label} field in: ${Object.keys(props).join(', ')}`)
  return k
}

async function readLayer(files, base) {
  const shp = files[`${base}.shp`]
  const dbf = files[`${base}.dbf`]
  const fc = await shapefile.read(shp, dbf, { encoding: 'utf-8' })
  return fc.features
}

const names = await listEntries(zipPath)
const layerBase = (level) => {
  const shp = names.find((n) => new RegExp(`adm(in)?${level}\\.shp$`, 'i').test(n))
  if (!shp) throw new Error(`No ADM${level} .shp in zip. Entries:\n${names.join('\n')}`)
  return shp.replace(/\.shp$/i, '')
}
const adm3 = layerBase(3)
const adm4 = layerBase(4)
console.log('Using layers:', adm3, adm4)

const files = await readEntries(zipPath, (n) =>
  [adm3, adm4].some((b) => n === `${b}.shp` || n === `${b}.dbf`),
)

const tidy = (geom) => simplify({ type: 'Feature', properties: {}, geometry: geom }, { tolerance: 0.00005, highQuality: true }).geometry
const isTarget = (p, k2, k3) =>
  String(p[k2]).toLowerCase() === PROVINCE && String(p[k3]).toLowerCase() === MUNICIPALITY

// Municipality (ADM3)
const a3 = await readLayer(files, adm3)
const p3 = a3[0].properties
const k3name = key(p3, /^adm3_(en|name)$/i, 'ADM3 name')
const k3code = key(p3, /^adm3_pcode$/i, 'ADM3 pcode')
const k2name3 = key(p3, /^adm2_(en|name)$/i, 'ADM2 name')
const muni = a3.filter((f) => isTarget(f.properties, k2name3, k3name))
if (muni.length !== 1) throw new Error(`Expected 1 Guindulman ADM3 feature, found ${muni.length}`)

// Barangays (ADM4)
const a4 = await readLayer(files, adm4)
const p4 = a4[0].properties
console.log('ADM4 fields:', Object.keys(p4).join(', '))
const k4name = key(p4, /^adm4_(en|name)$/i, 'ADM4 name')
const k4code = key(p4, /^adm4_pcode$/i, 'ADM4 pcode')
const k3name4 = key(p4, /^adm3_(en|name)$/i, 'ADM3 name')
const k2name4 = key(p4, /^adm2_(en|name)$/i, 'ADM2 name')
const brgys = a4.filter((f) => isTarget(f.properties, k2name4, k3name4))

const municipalityFC = featureCollection([
  {
    type: 'Feature',
    properties: { name: 'Guindulman', psgc_code: String(muni[0].properties[k3code]), source: SOURCE },
    geometry: tidy(muni[0].geometry),
  },
])
const barangayFC = featureCollection(
  brgys
    .map((f) => ({
      type: 'Feature',
      properties: {
        name: String(f.properties[k4name]).trim(),
        psgc_code: String(f.properties[k4code]),
        municipality: 'Guindulman',
        source: SOURCE,
      },
      geometry: tidy(f.geometry),
    }))
    .sort((a, b) => a.properties.name.localeCompare(b.properties.name)),
)

mkdirSync(outDir, { recursive: true })
writeFileSync(resolve(outDir, 'guindulman_municipality.geojson'), JSON.stringify(municipalityFC))
writeFileSync(resolve(outDir, 'guindulman_barangays.geojson'), JSON.stringify(barangayFC))

const dateField = Object.keys(p4).find((k) => /^(date|valid_?on)$/i.test(k))
const today = new Date().toISOString().slice(0, 10)
writeFileSync(
  resolve(outDir, 'SOURCE.md'),
  `# Boundary data source

- Dataset: Philippines – Subnational Administrative Boundaries (COD-AB)
- URL: https://data.humdata.org/dataset/cod-ab-phl
- Producers: National Mapping and Resource Information Authority (NAMRIA); Philippine Statistics Authority (PSA)
- Distributor: OCHA Humanitarian Data Exchange (HDX)
- License: Creative Commons Attribution for Intergovernmental Organisations (CC BY-IGO)
- Dataset last modified on HDX: 2026-05-28${dateField ? `\n- Boundary date field (${dateField}): ${new Date(p4[dateField]).toLocaleDateString('en-CA')}` : ''}
- Downloaded and extracted: ${today}
- Layers used: ${adm3} (municipality), ${adm4} (barangays)
- Filter: ADM2 = Bohol, ADM3 = Guindulman
- Processing: geometry simplified with turf.simplify (tolerance 0.00005°, high quality)
- Barangays extracted: ${barangayFC.features.length}

${barangayFC.features.map((f) => `- ${f.properties.name} (${f.properties.psgc_code})`).join('\n')}
`,
)
console.log(`Barangays (${barangayFC.features.length}):`)
for (const f of barangayFC.features) console.log(` - ${f.properties.name} ${f.properties.psgc_code}`)
