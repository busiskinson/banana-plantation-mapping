// Turns an uploaded file into GeoJSON features. Validation happens separately (validate.js).
import Papa from 'papaparse'
import wellknown from 'wellknown'
import shp from 'shpjs'
import JSZip from 'jszip'
import { kml } from '@tmcw/togeojson'

const FORMATS = {
  geojson: 'geojson',
  json: 'geojson',
  csv: 'csv',
  zip: 'shp_zip',
  kml: 'kml',
  kmz: 'kmz',
}

// KML styling keys that are not plantation data.
const KML_STYLE_KEYS = ['styleUrl', 'styleHash', 'styleMapHash', 'stroke', 'stroke-opacity', 'stroke-width', 'fill', 'fill-opacity', 'icon', 'visibility']

/** Drops altitude (KML/QGIS often add Z) — the database column is 2D. */
function to2D(geometry) {
  if (!geometry) return geometry
  const strip = (c) => (typeof c[0] === 'number' ? [c[0], c[1]] : c.map(strip))
  if (geometry.type === 'GeometryCollection') return { ...geometry, geometries: geometry.geometries.map(to2D) }
  const { bbox: _bbox, ...rest } = geometry
  return { ...rest, coordinates: strip(geometry.coordinates) }
}

function normalize(features) {
  return features.map((f) => ({
    type: 'Feature',
    properties: { ...(f.properties ?? {}) },
    geometry: to2D(f.geometry ?? null),
  }))
}

function fromGeoJSONText(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('The GeoJSON file could not be read (invalid JSON).')
  }
  if (data?.type === 'FeatureCollection') return data.features ?? []
  if (data?.type === 'Feature') return [data]
  if (data?.type && data.coordinates) return [{ type: 'Feature', properties: {}, geometry: data }]
  throw new Error('The GeoJSON file has no features.')
}

function fromCSVText(text) {
  const { data, meta } = Papa.parse(text, { header: true, skipEmptyLines: true, transformHeader: (h) => h.trim() })
  const fields = meta.fields ?? []
  const lower = fields.map((f) => f.toLowerCase())
  const wktField = fields[lower.indexOf('wkt')]
  if (!wktField) {
    const hasLatLng = ['latitude', 'lat'].some((k) => lower.includes(k)) && ['longitude', 'lon', 'lng'].some((k) => lower.includes(k))
    throw new Error(
      hasLatLng
        ? 'CSV rows with only latitude/longitude are points and cannot define plantation areas. Add a "wkt" polygon column.'
        : 'CSV needs a "wkt" column with polygon geometry.',
    )
  }
  return data.map((row) => {
    const { [wktField]: wkt, ...props } = row
    let geometry = null
    try {
      geometry = wkt ? wellknown.parse(wkt) : null
    } catch {
      geometry = null
    }
    return { type: 'Feature', properties: props, geometry }
  })
}

function fromKMLText(text) {
  const doc = new DOMParser().parseFromString(text, 'text/xml')
  if (doc.getElementsByTagName('parsererror').length) throw new Error('The KML file could not be read.')
  return kml(doc).features.map((f) => {
    const props = { ...f.properties }
    for (const k of KML_STYLE_KEYS) delete props[k]
    return { ...f, properties: props }
  })
}

async function fromKMZ(buffer) {
  const zip = await JSZip.loadAsync(buffer)
  const kmlEntry = Object.values(zip.files).find((e) => !e.dir && e.name.toLowerCase().endsWith('.kml'))
  if (!kmlEntry) throw new Error('The KMZ does not contain a KML file.')
  return fromKMLText(await kmlEntry.async('string'))
}

async function fromShapefileZip(buffer) {
  const zip = await JSZip.loadAsync(buffer)
  const hasShp = Object.values(zip.files).some((e) => !e.dir && e.name.toLowerCase().endsWith('.shp'))
  if (!hasShp) throw new Error('The ZIP does not contain a Shapefile (.shp).')
  const parsed = await shp(buffer) // reprojects to EPSG:4326 when a .prj is present
  const collections = Array.isArray(parsed) ? parsed : [parsed]
  return collections.flatMap((c) => c.features ?? [])
}

/**
 * @param {File} file
 * @returns {Promise<{ format: 'geojson'|'csv'|'shp_zip'|'kml'|'kmz', features: GeoJSON.Feature[] }>}
 */
export async function parseUpload(file) {
  const ext = (file.name.match(/\.([^.]+)$/)?.[1] ?? '').toLowerCase()
  const format = FORMATS[ext]
  if (!format) {
    throw new Error(`Unsupported file type ".${ext}". Use GeoJSON, CSV, zipped Shapefile, KML or KMZ.`)
  }
  let features
  if (format === 'geojson') features = fromGeoJSONText(await file.text())
  else if (format === 'csv') features = fromCSVText(await file.text())
  else if (format === 'kml') features = fromKMLText(await file.text())
  else if (format === 'kmz') features = await fromKMZ(await file.arrayBuffer())
  else features = await fromShapefileZip(await file.arrayBuffer())
  if (features.length === 0) throw new Error('The file contains no features.')
  return { format, features: normalize(features) }
}
