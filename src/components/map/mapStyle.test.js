import { buildMapStyle, SATELLITE_ATTRIBUTION, SATELLITE_TILES } from './mapStyle.js'

const EXPECTED_URL = 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg'
const EXPECTED_ATTR =
  'EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2024)'

test('satellite style uses the EOX Sentinel-2 cloudless tiles with exact attribution', () => {
  const style = buildMapStyle({ satellite: true })
  expect(style.version).toBe(8)
  expect(style.sources.satellite.type).toBe('raster')
  expect(style.sources.satellite.tiles).toEqual([EXPECTED_URL])
  expect(style.sources.satellite.attribution).toBe(EXPECTED_ATTR)
  expect(style.sources.satellite.tileSize).toBe(256)
  expect(style.sources.satellite.maxzoom).toBe(17)
  expect(SATELLITE_TILES).toBe(EXPECTED_URL)
  expect(SATELLITE_ATTRIBUTION).toBe(EXPECTED_ATTR)
})

test('fallback style has no satellite source and a dark background layer', () => {
  const style = buildMapStyle({ satellite: false })
  expect(style.sources.satellite).toBeUndefined()
  const bg = style.layers.find((l) => l.type === 'background')
  expect(bg.paint['background-color']).toBe('#0E1311')
})

test('plantation fill, outline and dots are all coloured by variety', async () => {
  const { addDataLayers } = await import('./mapStyle.js')
  const { varietyColorExpression } = await import('./varieties.js')
  const layers = []
  const map = { hasImage: () => false, addImage() {}, addSource() {}, addLayer: (l) => layers.push(l) }
  const empty = { type: 'FeatureCollection', features: [] }
  addDataLayers(map, { municipality: empty, barangays: empty, plantations: empty })
  const byId = Object.fromEntries(layers.map((l) => [l.id, l]))
  expect(byId['plantation-fill'].paint['fill-color']).toEqual(varietyColorExpression())
  expect(byId['plantation-outline'].paint['line-color']).toEqual(varietyColorExpression())
  expect(byId['plantation-points'].paint['circle-color']).toEqual(varietyColorExpression())
})
