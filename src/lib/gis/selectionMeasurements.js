import { areaHa, areaKm2, neighbours, perimeterKm, shareInside } from './analysis.js'

// Measurements for the selected feature. A malformed geometry (possible in database data) makes
// Turf throw; return null so the panel simply omits the measurements instead of blanking the page.

export function barangayMeasurements(feature, barangays) {
  try {
    return { areaKm2: areaKm2(feature), perimeterKm: perimeterKm(feature), neighbours: neighbours(feature, barangays) }
  } catch (err) {
    console.warn('Could not measure barangay', feature?.properties?.name, err)
    return null
  }
}

export function plantationMeasurements(feature, home) {
  try {
    return {
      areaHa: areaHa(feature),
      perimeterM: perimeterKm(feature) * 1000,
      sharePct: home ? shareInside(feature, home) : 0,
    }
  } catch (err) {
    console.warn('Could not measure plantation', feature?.properties?.plantation_code, err)
    return null
  }
}
