import { expect, test } from 'vitest'
import L from 'leaflet'
import { isLiveMap, syncVisibility } from './syncVisibility.js'
import { loadBoundaries } from '../../test/fixtures.js'

function makeMap() {
  const div = document.createElement('div')
  document.body.append(div)
  const map = L.map(div).fitBounds([[9.7, 124.4], [9.85, 124.55]])
  const { barangays, municipality } = loadBoundaries()
  const layers = {
    barangays: L.geoJSON(barangays),
    municipality: L.geoJSON(municipality),
    plantations: L.geoJSON({ type: 'FeatureCollection', features: [] }),
    dots: L.layerGroup(),
    labels: L.layerGroup(),
  }
  return { map, layers }
}
const allOn = { plantations: true, municipality: true, barangays: true, labels: true, satellite: true }

test('a live map is recognised; a removed one is not', () => {
  const { map } = makeMap()
  expect(isLiveMap(map)).toBe(true)
  map.remove()
  expect(isLiveMap(map)).toBe(false)
  expect(isLiveMap(null)).toBe(false)
})

test('syncing layers on a live map adds and removes them', () => {
  const { map, layers } = makeMap()
  syncVisibility(map, layers, null, allOn)
  expect(map.hasLayer(layers.barangays)).toBe(true)
  syncVisibility(map, layers, null, { ...allOn, barangays: false })
  expect(map.hasLayer(layers.barangays)).toBe(false)
})

test('syncing layers on a map that was already removed (hot reload) does not throw', () => {
  const { map, layers } = makeMap()
  map.remove()
  expect(() => syncVisibility(map, layers, null, allOn)).not.toThrow()
})
