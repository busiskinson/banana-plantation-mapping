import { getAdapter } from './data-source-service.js'

/** @returns {Promise<GeoJSON.FeatureCollection>} plantations the public may see */
export function getPublicPlantations() {
  return getAdapter().getPublicPlantations()
}

/** @returns {Promise<GeoJSON.Feature | null>} */
export async function getPlantationById(id) {
  const fc = await getPublicPlantations()
  return fc.features.find((f) => f.properties.id === id) ?? null
}

/** @returns {Promise<object>} summary statistics (flagged `is_demo` in mock mode) */
export function getSummaryStats() {
  return getAdapter().getSummaryStats()
}
