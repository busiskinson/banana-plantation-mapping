// Checks uploaded features before they are sent to the database (which re-checks the same rules).
import { area, bbox, booleanIntersects, booleanValid, booleanWithin, kinks } from '@turf/turf'

const BARANGAY_KEYS = ['barangay', 'brgy', 'brgy_name', 'adm4_en']
// Shapefile (DBF) column names are cut to 10 characters, e.g. date_collected → date_colle.
const DATE_KEYS = ['date_collected', 'date_colle', 'date', 'survey_date']
const CODE_KEYS = ['plantation_code', 'plantation', 'plant_code', 'code']
const REMARK_KEYS = ['remarks', 'remark', 'notes']
const VARIETY_KEYS = ['variety']
// Fields the system fills in itself; a file column with the same name must not override them.
const KNOWN_KEYS = new Set(['area_ha', 'barangay_psgc', ...REMARK_KEYS, ...CODE_KEYS, ...BARANGAY_KEYS, ...DATE_KEYS, ...VARIETY_KEYS])

// Common spellings → the standard names the map colours (Lakatan, Saba (Cardaba), Latundan, Cavendish).
const VARIETY_ALIASES = {
  lakatan: 'Lakatan',
  saba: 'Saba (Cardaba)',
  cardaba: 'Saba (Cardaba)',
  'saba (cardaba)': 'Saba (Cardaba)',
  'saba cardaba': 'Saba (Cardaba)',
  'saba/cardaba': 'Saba (Cardaba)',
  latundan: 'Latundan',
  cavendish: 'Cavendish',
}

/** Standard variety name; unknown values are kept as written; blank → null. */
function standardVariety(value) {
  const text = String(value ?? '').trim()
  if (!text) return null
  return VARIETY_ALIASES[text.toLowerCase().replace(/\s+/g, ' ')] ?? text
}
const PH_BOX = { minX: 116, maxX: 127, minY: 4, maxY: 21 }
const PROJECTED_MSG = "Coordinates don't look like longitude/latitude (EPSG:4326). Re-export from QGIS as EPSG:4326."

/** "Tabajan (Pob.)", "tabajan poblacion" and "TABAJAN" all compare equal. */
export function normalizeBarangay(name) {
  return String(name)
    .toLowerCase()
    .replace(/\(pob\.?\)/g, ' poblacion ')
    .replace(/\bpob\.?(?=\s|$)/g, ' poblacion ')
    .replace(/[^a-z0-9ñ]+/g, ' ')
    .trim()
}
const withoutPoblacion = (n) => n.replace(/\s*poblacion$/, '').trim()

/** Case-insensitive property lookup by any of several names. */
function pick(props, keys) {
  const entry = Object.entries(props ?? {}).find(([k]) => keys.includes(k.toLowerCase()))
  return entry ? entry[1] : undefined
}

function polygonsOf(geometry) {
  if (geometry.type === 'Polygon') return [{ type: 'Polygon', coordinates: geometry.coordinates }]
  return geometry.coordinates.map((coordinates) => ({ type: 'Polygon', coordinates }))
}

function findBarangay(name, barangays) {
  const n = normalizeBarangay(name)
  return (
    barangays.features.find((f) => normalizeBarangay(f.properties.name) === n) ??
    barangays.features.find((f) => withoutPoblacion(normalizeBarangay(f.properties.name)) === withoutPoblacion(n))
  )
}

/** null when the coordinates look like lon/lat inside the Philippines, otherwise the message to show. */
function coordinateProblem(geometry) {
  const [minX, minY, maxX, maxY] = bbox(geometry)
  if (Math.abs(minX) > 180 || Math.abs(maxX) > 180 || Math.abs(minY) > 90 || Math.abs(maxY) > 90) return PROJECTED_MSG
  if (minX < PH_BOX.minX || maxX > PH_BOX.maxX || minY < PH_BOX.minY || maxY > PH_BOX.maxY) {
    return 'Coordinates are outside the Philippines.'
  }
  return null
}

const isISODate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.trim()) && !Number.isNaN(Date.parse(v.trim()))

/**
 * @param {GeoJSON.Feature[]} features
 * @param {{ barangays: GeoJSON.FeatureCollection, municipality: GeoJSON.FeatureCollection }} boundaries
 * @returns {{ rows: Array<{ index: number, feature: GeoJSON.Feature, errors: string[], warnings: string[], barangay?: object, code: string, areaHa: number|null }>, validCount: number, errorCount: number }}
 */
export function validateFeatures(features, { barangays, municipality }) {
  const muni = municipality.features[0]
  const seenCodes = new Map()

  const rows = features.map((feature, index) => {
    const errors = []
    const warnings = []
    const props = feature.properties ?? {}
    const geometry = feature.geometry
    let areaHa = null

    // Geometry
    if (!geometry || !geometry.type) {
      errors.push('Geometry could not be read.')
    } else if (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon') {
      errors.push(`Geometry must be a polygon (found ${geometry.type}).`)
    } else if (coordinateProblem(geometry)) {
      errors.push(coordinateProblem(geometry))
    } else if (!booleanValid(geometry) || kinks(geometry).features.length > 0) {
      // booleanValid misses self-crossing rings; kinks() finds them (PostGIS ST_IsValid would refuse them).
      errors.push('Polygon is invalid (e.g. it crosses itself).')
    } else {
      areaHa = area(geometry) / 10000
      if (!polygonsOf(geometry).every((p) => booleanWithin(p, muni))) errors.push('Polygon is outside the Guindulman boundary.')
    }

    // Barangay
    const brgyName = pick(props, BARANGAY_KEYS)
    let barangay
    if (brgyName === undefined || String(brgyName).trim() === '') {
      errors.push('Missing "barangay".')
    } else {
      barangay = findBarangay(brgyName, barangays)
      if (!barangay) errors.push(`Unknown barangay "${String(brgyName).trim()}".`)
      else if (areaHa !== null && !errors.length && !booleanIntersects(geometry, barangay)) {
        errors.push(`Polygon is not in barangay "${barangay.properties.name}".`)
      }
    }

    // Date
    const date = pick(props, DATE_KEYS)
    if (!isISODate(date)) errors.push('Missing or invalid "date_collected" (use YYYY-MM-DD).')

    // Stated vs mapped area
    const stated = props.area_ha !== undefined && props.area_ha !== '' ? Number(props.area_ha) : null
    if (stated !== null && areaHa !== null && Number.isFinite(stated) && Math.abs(stated - areaHa) / areaHa > 0.1) {
      warnings.push(`Stated area ${stated} ha differs from mapped area ${areaHa.toFixed(2)} ha.`)
    }

    // Plantation code
    const rawCode = pick(props, CODE_KEYS)
    let code = rawCode !== undefined && rawCode !== null ? String(rawCode).trim() : ''
    if (!code) {
      code = `P-${String(index + 1).padStart(3, '0')}`
      warnings.push(`Plantation code generated: ${code}`)
    }
    if (seenCodes.has(code)) errors.push(`Duplicate plantation_code "${code}".`)
    else seenCodes.set(code, index)

    return { index, feature, errors, warnings, barangay, code, areaHa, date: isISODate(date) ? date.trim() : null }
  })

  const errorCount = rows.filter((r) => r.errors.length).length
  return { rows, validCount: rows.length - errorCount, errorCount }
}

/**
 * Converts validated rows into the FeatureCollection the create_dataset RPC expects.
 * Only allowed when every row is valid.
 */
export function toRpcFeatures(rows, _barangays) {
  if (rows.some((r) => r.errors.length)) throw new Error('Fix the errors before submitting.')
  return {
    type: 'FeatureCollection',
    features: rows.map((r) => {
      const extra = Object.fromEntries(
        Object.entries(r.feature.properties ?? {}).filter(([k]) => !KNOWN_KEYS.has(k.toLowerCase())),
      )
      const remarks = pick(r.feature.properties, REMARK_KEYS)
      // Saved under one name ("variety"), whatever the file's column capitalisation or spelling.
      const variety = standardVariety(pick(r.feature.properties, VARIETY_KEYS))
      return {
        type: 'Feature',
        geometry: r.feature.geometry,
        // Resolved values go last so a file column can never override them.
        properties: {
          ...extra,
          plantation_code: r.code,
          barangay_psgc: r.barangay.properties.psgc_code,
          date_collected: r.date,
          ...(remarks ? { remarks: String(remarks) } : {}),
          ...(variety ? { variety } : {}),
        },
      }
    }),
  }
}
