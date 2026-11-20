import { bbox } from '@turf/turf'
import { getAdapter } from './data-source-service.js'

/** @returns {Promise<{ municipality: GeoJSON.FeatureCollection, barangays: GeoJSON.FeatureCollection }>} */
export function getBoundaries() {
  return getAdapter().getBoundaries()
}

const MAX_RESULTS = 8

// "(Pob.)" is the PSA abbreviation for Poblacion (town center); let people search either form.
const searchText = (name) => {
  const n = name.toLowerCase()
  return n.includes('(pob.)') ? `${n} poblacion` : n
}

/**
 * Pure, case-insensitive substring search over barangay names and plantation codes.
 * @param {string} query
 * @param {{ barangays?: GeoJSON.FeatureCollection, plantations?: GeoJSON.FeatureCollection }} data
 * @returns {Array<{ type: 'barangay' | 'plantation', id: string, label: string, bbox: number[] }>}
 */
export function searchMap(query, { barangays, plantations } = {}) {
  const q = (query ?? '').trim().toLowerCase()
  if (q.length < 2) return []
  const brgy = (barangays?.features ?? [])
    .filter((f) => searchText(f.properties.name).includes(q))
    .map((f) => ({ type: 'barangay', id: f.properties.psgc_code, label: f.properties.name, bbox: bbox(f) }))
  const plant = (plantations?.features ?? [])
    .filter((f) => f.properties.plantation_code.toLowerCase().includes(q))
    .map((f) => ({ type: 'plantation', id: f.properties.id, label: f.properties.plantation_code, bbox: bbox(f) }))
  return [...brgy, ...plant].slice(0, MAX_RESULTS)
}
