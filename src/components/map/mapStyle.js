// Leaflet styles, panes and tile settings for the Guindulman map viewer.
import { pointOnFeature } from '@turf/turf'
import { varietyColor } from './varieties.js'

export const SATELLITE_TILES =
  'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg'
export const SATELLITE_ATTRIBUTION =
  'EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2024)'
export const BOUNDARY_ATTRIBUTION = 'Boundaries: NAMRIA / PSA via OCHA HDX (CC BY-IGO)'

/** Bohol-wide extent used as the opening view before flying to Guindulman. */
export const BOHOL_BOUNDS = [123.6, 9.5, 124.65, 10.25]

export const COLORS = {
  background: '#1D3A26', // = --map-base
  gold: '#D8AD32', // = --c-gold
  goldLight: '#F5D76E',
  line: '#F5F5F5',
  plantation: '#7FA650',
}

/** Leaflet panes, bottom to top (Leaflet's own overlay pane is 400, markers 600, popups 700). */
export const PANES = {
  barangays: { name: 'barangays', zIndex: 410 },
  municipality: { name: 'municipality', zIndex: 420 },
  plantations: { name: 'plantations', zIndex: 430 },
  dots: { name: 'plantation-dots', zIndex: 440 },
  labels: { name: 'barangay-labels', zIndex: 450 },
  measure: { name: 'measure', zIndex: 460 },
}

/** [minLng, minLat, maxLng, maxLat] → Leaflet [[south, west], [north, east]]. */
export const toLatLngBounds = ([minLng, minLat, maxLng, maxLat]) => [
  [minLat, minLng],
  [maxLat, maxLng],
]

/** Options for the EOxCloudless tile layer (tiles exist up to zoom 17; Leaflet upscales beyond). */
export const satelliteLayerOptions = () => ({
  maxNativeZoom: 17,
  maxZoom: 19,
  attribution: SATELLITE_ATTRIBUTION,
  opacity: 0.92,
})

export const municipalityStyle = () => ({ color: COLORS.gold, weight: 2.5, fill: false, interactive: false })

/** Barangays keep a near-invisible fill so the whole area is clickable; hover brightens the edge. */
export const barangayStyle = (selected, hovered = false) => ({
  color: hovered ? COLORS.goldLight : COLORS.line,
  opacity: hovered ? 0.95 : 0.5,
  weight: hovered ? 1.5 : 1,
  fillColor: COLORS.gold,
  fillOpacity: selected ? 0.16 : hovered ? 0.07 : 0.001,
})

export function plantationStyle(feature, selected) {
  const c = varietyColor(feature.properties.variety)
  return { fillColor: c, fillOpacity: 0.45, color: selected ? COLORS.gold : c, weight: selected ? 3 : 1.5 }
}

export function plantationDotStyle(feature, selected) {
  return {
    radius: 6,
    fillColor: varietyColor(feature.properties.variety),
    fillOpacity: 0.95,
    color: selected ? COLORS.gold : COLORS.line,
    weight: selected ? 3 : 1.5,
  }
}

/** Below this zoom, plantations (40–120 m) are only pixels wide, so they also get a marker dot. */
export const POINT_MAX_ZOOM = 14

/** Label anchor guaranteed to sit on the polygon (centroids of concave barangays can fall outside). */
export const labelPoint = (feature) => pointOnFeature(feature).geometry.coordinates
