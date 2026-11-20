// MapLibre style + data layers for the Guindulman map viewer (spec §5.3, §7).
import { pointOnFeature } from '@turf/turf'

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

/** 8×8 diagonal hatch, built from raw pixels so it needs no canvas. Marks plantations as illustrative. */
function hatchImage() {
  const size = 8
  const data = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const on = (x + y) % size < 2
      const i = (y * size + x) * 4
      // light green stripes over a mid green base
      data[i] = on ? 200 : 127
      data[i + 1] = on ? 230 : 166
      data[i + 2] = on ? 150 : 80
      data[i + 3] = on ? 230 : 150
    }
  }
  return { width: size, height: size, data }
}

/**
 * Adds boundary + plantation sources/layers to a loaded map.
 * @param {import('maplibre-gl').Map} map
 * @param {{ municipality: object, barangays: object, plantations: object }} data
 */
export function addDataLayers(map, { municipality, barangays, plantations }) {
  if (!map.hasImage('hatch')) map.addImage('hatch', hatchImage())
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
    paint: { 'fill-pattern': 'hatch', 'fill-opacity': 0.85 },
  })
  map.addLayer({
    id: LAYER_IDS.plantationOutline,
    type: 'line',
    source: 'plantations',
    paint: { 'line-color': COLORS.plantation, 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.8, 16, 2] },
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
      'circle-color': COLORS.plantation,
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
