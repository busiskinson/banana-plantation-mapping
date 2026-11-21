// Geographic calculations for the map's GIS tools (Turf.js). These are CALCULATED from the
// boundary/plantation geometry — not official municipal statistics.
import {
  area,
  booleanIntersects,
  booleanPointInPolygon,
  buffer,
  distance,
  featureCollection,
  intersect,
  length,
  point,
  polygonToLine,
} from '@turf/turf'

export const areaKm2 = (feature) => area(feature) / 1e6
export const areaHa = (feature) => area(feature) / 1e4
export const perimeterKm = (feature) => length(polygonToLine(feature), { units: 'kilometers' })

/** Great-circle distance between two [lng, lat] points, in metres. */
export const distanceMeters = (a, b) => distance(point(a), point(b), { units: 'meters' })

const twoDecimals = (n) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const formatHa = (ha) => `${twoDecimals(ha)} ha`
export const formatArea = (km2) => `${twoDecimals(km2)} km² · ${formatHa(km2 * 100)}`
export const formatDistance = (m) => (m < 1000 ? `${Math.round(m)} m` : `${twoDecimals(m / 1000)} km`)
export function formatCoord(lat, lng) {
  const ns = lat < 0 ? 'S' : 'N'
  const ew = lng < 0 ? 'W' : 'E'
  return `${Math.abs(lat).toFixed(5)}° ${ns}, ${Math.abs(lng).toFixed(5)}° ${ew}`
}

/** The barangay containing a [lng, lat] point, or null (e.g. at sea / outside Guindulman). */
export function barangayAt(lngLat, barangays) {
  const pt = point(lngLat)
  return barangays.features.find((f) => booleanPointInPolygon(pt, f)) ?? null
}

/**
 * Names of barangays that border this one. Boundaries are simplified, so neighbours may have
 * tiny gaps between them: anything within `toleranceM` metres counts as touching.
 */
export function neighbours(feature, barangays, toleranceM = 10) {
  const grown = buffer(feature, toleranceM, { units: 'meters' })
  return barangays.features
    .filter((f) => f.properties.psgc_code !== feature.properties.psgc_code && booleanIntersects(grown, f))
    .map((f) => f.properties.name)
    .sort((a, b) => a.localeCompare(b))
}

/** Percentage (0–100) of a plantation's area that lies inside the given barangay. */
export function shareInside(plantation, barangay) {
  const total = area(plantation)
  if (!total) return 0
  const inside = intersect(featureCollection([plantation, barangay]))
  return inside ? (area(inside) / total) * 100 : 0
}
