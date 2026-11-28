import { expect, test } from 'vitest'
import {
  barangayStyle,
  COLORS,
  municipalityStyle,
  PANES,
  plantationDotStyle,
  plantationStyle,
  SATELLITE_ATTRIBUTION,
  SATELLITE_TILES,
  satelliteLayerOptions,
  toLatLngBounds,
} from './mapStyle.js'

const EXPECTED_URL = 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg'
const EXPECTED_ATTR =
  'EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2024)'

test('satellite layer uses the EOX Sentinel-2 cloudless 2024 tiles with exact attribution', () => {
  expect(SATELLITE_TILES).toBe(EXPECTED_URL)
  expect(SATELLITE_ATTRIBUTION).toBe(EXPECTED_ATTR)
  const opts = satelliteLayerOptions()
  expect(opts.maxNativeZoom).toBe(17)
  expect(opts.attribution).toBe(EXPECTED_ATTR)
  expect(opts.opacity).toBe(0.92)
})

test('municipality outline is gold and barangays are clickable but nearly invisible until selected', () => {
  expect(municipalityStyle().color).toBe('#D8AD32')
  expect(COLORS.line).toBe('#F5F5F5')
  expect(barangayStyle(true).fillOpacity).toBe(0.16)
  expect(barangayStyle(false).fillOpacity).toBeLessThanOrEqual(0.01)
  expect(barangayStyle(false).fillOpacity).toBeGreaterThan(0)
})

test('a hovered barangay brightens, and keeps its selected fill', () => {
  expect(barangayStyle(false, true)).toMatchObject({ color: '#F5D76E', fillOpacity: 0.07, opacity: 0.95 })
  expect(barangayStyle(true, true).fillOpacity).toBe(0.16)
  expect(barangayStyle(false)).toMatchObject({ color: '#F5F5F5', opacity: 0.5 })
})

test('plantations are coloured by variety, gold when selected, grey without a variety', () => {
  const latundan = { properties: { variety: 'Latundan' } }
  expect(plantationStyle(latundan, false)).toMatchObject({ fillColor: '#E86FA8', color: '#E86FA8', fillOpacity: 0.45 })
  expect(plantationStyle(latundan, true)).toMatchObject({ color: COLORS.gold, weight: 3 })
  expect(plantationStyle({ properties: {} }, false).fillColor).toBe('#9AA0A6')
  expect(plantationDotStyle(latundan, false).fillColor).toBe('#E86FA8')
  expect(plantationDotStyle(latundan, true).color).toBe(COLORS.gold)
})

test('panes stack boundaries below plantations, labels and the measure line on top', () => {
  const order = ['barangays', 'municipality', 'plantations', 'dots', 'labels', 'measure'].map((k) => PANES[k].zIndex)
  expect(order).toEqual([...order].sort((a, b) => a - b))
  expect(new Set(order).size).toBe(order.length)
})

test('bbox [minLng, minLat, maxLng, maxLat] becomes Leaflet [[lat, lng], [lat, lng]]', () => {
  expect(toLatLngBounds([1, 2, 3, 4])).toEqual([[2, 1], [4, 3]])
})
