// MapLibre style + data layers for the Guindulman map viewer (spec §5.3, §7).
import { pointOnFeature } from '@turf/turf'
import { varietyColor, varietyColorExpression } from './varieties.js'

export const SATELLITE_TILES =
  'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg'
export const SATELLITE_ATTRIBUTION =
  'EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2024)'
export const BOUNDARY_ATTRIBUTION = 'Boundaries: NAMRIA / PSA via OCHA HDX (CC BY-IGO)'

/** Bohol-wide extent used as the opening view before flying to Guindulman. */
export const BOHOL_BOUNDS = [123.6, 9.5, 124.65, 10.25]

export const COLORS = {
  background: '#0E1311',
  gold: '#C9A227',
  line: '#F2F1EC',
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

/** Barangays keep a near-invisible fill so the whole area is clickable. */
export const barangayStyle = (selected) => ({
  color: COLORS.line,
  opacity: 0.5,
  weight: 1,
  fillColor: COLORS.gold,
  fillOpacity: selected ? 0.16 : 0.001,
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

/** Layer ids, in draw order. "barangay-labels" are HTML markers (no remote glyphs → works offline). */
export const LAYER_IDS = {
  background: 'background',
  satellite: 'satellite',
  barangayFill: 'barangay-fill',
  barangayLines: 'barangay-lines',
  municipalityOutline: 'municipality-outline',
  plantationFill: 'plantation-fill',
  plantationOutline: 'plantation-outline',
  plantationSelected: 'plantation-selected',
  plantationPoints: 'plantation-points',
}

/** Below this zoom, plantations (40–120 m) are only pixels wide, so they also get a marker dot. */
export const POINT_MAX_ZOOM = 14

/**
 * Base style. Data sources are added by addDataLayers() after the map loads.
 * @param {{ satellite: boolean }} opts
 */
export function buildMapStyle({ satellite }) {
  const style = {
    version: 8,
    sources: {},
    layers: [
      { id: LAYER_IDS.background, type: 'background', paint: { 'background-color': COLORS.background } },
    ],
  }
  if (satellite) {
    style.sources.satellite = {
      type: 'raster',
      tiles: [SATELLITE_TILES],
      tileSize: 256,
      maxzoom: 17,
      attribution: SATELLITE_ATTRIBUTION,
    }
    style.layers.push({ id: LAYER_IDS.satellite, type: 'raster', source: 'satellite', paint: { 'raster-opacity': 0.92 } })
  }
  return style
}

/**
 * Adds boundary + plantation sources/layers to a loaded map.
 * @param {import('maplibre-gl').Map} map
 * @param {{ municipality: object, barangays: object, plantations: object }} data
 */
export function addDataLayers(map, { municipality, barangays, plantations }) {
  map.addSource('municipality', { type: 'geojson', data: municipality })
  map.addSource('barangays', { type: 'geojson', data: barangays, promoteId: 'psgc_code' })
  map.addSource('plantations', { type: 'geojson', data: plantations, promoteId: 'id' })

  map.addLayer({
    id: LAYER_IDS.barangayFill,
    type: 'fill',
    source: 'barangays',
    paint: {
      'fill-color': COLORS.gold,
      'fill-opacity': ['case', ['boolean', ['feature-state', 'selected'], false], 0.16, 0.001],
    },
  })
  map.addLayer({
    id: LAYER_IDS.barangayLines,
    type: 'line',
    source: 'barangays',
    paint: { 'line-color': COLORS.line, 'line-opacity': 0.5, 'line-width': 1 },
  })
  map.addLayer({
    id: LAYER_IDS.municipalityOutline,
    type: 'line',
    source: 'municipality',
    paint: { 'line-color': COLORS.gold, 'line-width': 2.5 },
  })
  map.addLayer({
    id: LAYER_IDS.plantationFill,
    type: 'fill',
    source: 'plantations',
    paint: { 'fill-color': varietyColorExpression(), 'fill-opacity': 0.45 },
  })
  map.addLayer({
    id: LAYER_IDS.plantationOutline,
    type: 'line',
    source: 'plantations',
    paint: { 'line-color': varietyColorExpression(), 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.8, 16, 2] },
  })
  map.addSource('plantation-points', {
    type: 'geojson',
    data: {
      type: 'FeatureCollection',
      features: plantations.features.map((f) => ({
        type: 'Feature',
        properties: f.properties,
        geometry: pointOnFeature(f).geometry,
      })),
    },
  })
  map.addLayer({
    id: LAYER_IDS.plantationPoints,
    type: 'circle',
    source: 'plantation-points',
    maxzoom: POINT_MAX_ZOOM,
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 4, 13.5, 7],
      'circle-color': varietyColorExpression(),
      'circle-stroke-color': '#F2F1EC',
      'circle-stroke-width': 1.5,
      'circle-opacity': 0.95,
    },
  })
  map.addLayer({
    id: LAYER_IDS.plantationSelected,
    type: 'line',
    source: 'plantations',
    filter: ['==', ['get', 'id'], ''],
    paint: { 'line-color': COLORS.gold, 'line-width': 3 },
  })
}

/** Label anchor guaranteed to sit on the polygon (centroids of concave barangays can fall outside). */
export const labelPoint = (feature) => pointOnFeature(feature).geometry.coordinates
