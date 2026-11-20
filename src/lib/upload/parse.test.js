import { expect, test } from 'vitest'
import JSZip from 'jszip'
import shpwrite from '@mapbox/shp-write'
import { parseUpload } from './parse.js'

// A ~100 m square inside barangay Bato.
const RING = [[124.48, 9.772], [124.481, 9.772], [124.481, 9.773], [124.48, 9.773], [124.48, 9.772]]
const POLY = { type: 'Polygon', coordinates: [RING] }
const file = (content, name, type = 'text/plain') => new File([content], name, { type })

const KML = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2"><Document><Placemark>
  <name>Plot A</name>
  <ExtendedData><Data name="barangay"><value>Bato</value></Data><Data name="date_collected"><value>2026-03-01</value></Data></ExtendedData>
  <Polygon><outerBoundaryIs><LinearRing><coordinates>
    124.48,9.772,0 124.481,9.772,0 124.481,9.773,0 124.48,9.773,0 124.48,9.772,0
  </coordinates></LinearRing></outerBoundaryIs></Polygon>
</Placemark></Document></kml>`

test('reads a GeoJSON FeatureCollection', async () => {
  const fc = { type: 'FeatureCollection', features: [
    { type: 'Feature', properties: { barangay: 'Bato' }, geometry: POLY },
    { type: 'Feature', properties: { barangay: 'Bato' }, geometry: POLY },
  ] }
  const out = await parseUpload(file(JSON.stringify(fc), 'survey.geojson'))
  expect(out.format).toBe('geojson')
  expect(out.features).toHaveLength(2)
})

test('reports unreadable GeoJSON clearly', async () => {
  await expect(parseUpload(file('{not json', 'bad.geojson'))).rejects.toThrow('The GeoJSON file could not be read (invalid JSON).')
})

test('reads a CSV with a WKT polygon column', async () => {
  const csv = `barangay,date_collected,wkt\nBato,2026-03-01,"POLYGON((124.48 9.772, 124.481 9.772, 124.481 9.773, 124.48 9.773, 124.48 9.772))"\n`
  const out = await parseUpload(file(csv, 'survey.csv'))
  expect(out.format).toBe('csv')
  expect(out.features[0].geometry.type).toBe('Polygon')
  expect(out.features[0].properties).toEqual({ barangay: 'Bato', date_collected: '2026-03-01' })
})

test('explains that latitude/longitude-only CSV rows cannot define areas', async () => {
  const csv = 'barangay,latitude,longitude\nBato,9.772,124.48\n'
  await expect(parseUpload(file(csv, 'points.csv'))).rejects.toThrow(
    'CSV rows with only latitude/longitude are points and cannot define plantation areas. Add a "wkt" polygon column.',
  )
})

test('rejects a CSV without any geometry column', async () => {
  await expect(parseUpload(file('barangay,area\nBato,1\n', 'x.csv'))).rejects.toThrow('CSV needs a "wkt" column with polygon geometry.')
})

test('reads KML and drops altitude so coordinates are 2D', async () => {
  const out = await parseUpload(file(KML, 'plots.kml'))
  expect(out.format).toBe('kml')
  expect(out.features[0].geometry.type).toBe('Polygon')
  expect(out.features[0].geometry.coordinates[0][0]).toEqual([124.48, 9.772])
  expect(out.features[0].properties.barangay).toBe('Bato')
})

test('reads KMZ (zipped KML)', async () => {
  const zip = new JSZip()
  zip.file('doc.kml', KML)
  const buf = await zip.generateAsync({ type: 'arraybuffer' })
  const out = await parseUpload(file(buf, 'plots.kmz', 'application/vnd.google-earth.kmz'))
  expect(out.format).toBe('kmz')
  expect(out.features).toHaveLength(1)
})

test('reads a zipped Shapefile', async () => {
  const fc = { type: 'FeatureCollection', features: [{ type: 'Feature', properties: { barangay: 'Bato', date_collected: '2026-03-01' }, geometry: POLY }] }
  const buf = await shpwrite.zip(fc, { outputType: 'arraybuffer', compression: 'STORE' })
  const out = await parseUpload(file(buf, 'plots.zip', 'application/zip'))
  expect(out.format).toBe('shp_zip')
  expect(out.features[0].geometry.type).toBe('Polygon')
  expect(out.features[0].properties.barangay).toBe('Bato')
})

test('a ZIP without a .shp is explained', async () => {
  const zip = new JSZip()
  zip.file('readme.txt', 'hello')
  const buf = await zip.generateAsync({ type: 'arraybuffer' })
  await expect(parseUpload(file(buf, 'stuff.zip'))).rejects.toThrow('The ZIP does not contain a Shapefile (.shp).')
})

test('unsupported file types are named in the message', async () => {
  await expect(parseUpload(file('hello', 'notes.txt'))).rejects.toThrow(
    'Unsupported file type ".txt". Use GeoJSON, CSV, zipped Shapefile, KML or KMZ.',
  )
})
