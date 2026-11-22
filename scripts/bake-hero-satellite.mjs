// Bakes the EOxCloudless 2024 satellite tiles covering Guindulman into ONE image for the homepage
// 3D hero, so it works offline and loads fast.
// Output: public/media/guindulman-satellite.jpg + guindulman-satellite.json (geographic bounds).
// Imagery: EOxCloudless 2024 by EOX IT Services GmbH (contains modified Copernicus Sentinel data
// 2024), CC BY-NC-SA 4.0 — non-commercial use, credit shown on the homepage.
// Usage: node scripts/bake-hero-satellite.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { bbox } from '@turf/turf'
import jpeg from 'jpeg-js'
import { lngLatToTile, tileBoundsLngLat } from './lib/tiles.mjs'

const ZOOM = 14
const TILE = 256
const MARGIN = 0.03
const TILE_URL = 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg'
const ATTRIBUTION =
  'EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2024)'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = resolve(root, 'public/media')
const municipality = JSON.parse(readFileSync(resolve(root, 'public/data/boundaries/guindulman_municipality.geojson'), 'utf8'))

const [w0, s0, e0, n0] = bbox(municipality)
const padX = (e0 - w0) * MARGIN
const padY = (n0 - s0) * MARGIN
const nw = lngLatToTile(w0 - padX, n0 + padY, ZOOM)
const se = lngLatToTile(e0 + padX, s0 - padY, ZOOM)
const cols = se.x - nw.x + 1
const rows = se.y - nw.y + 1
const width = cols * TILE
const height = rows * TILE
console.log(`Fetching ${cols * rows} tiles (${cols}×${rows}) at zoom ${ZOOM}…`)

const canvas = Buffer.alloc(width * height * 4)
for (let ty = 0; ty < rows; ty++) {
  for (let tx = 0; tx < cols; tx++) {
    const url = TILE_URL.replace('{z}', ZOOM).replace('{y}', nw.y + ty).replace('{x}', nw.x + tx)
    const res = await fetch(url, { headers: { 'User-Agent': 'banana-plantation-mapping/1.0 (thesis prototype)' } })
    if (!res.ok) throw new Error(`Tile ${url} failed: HTTP ${res.status}`)
    const img = jpeg.decode(Buffer.from(await res.arrayBuffer()), { useTArray: true })
    for (let y = 0; y < TILE; y++) {
      const src = y * TILE * 4
      const dst = ((ty * TILE + y) * width + tx * TILE) * 4
      canvas.set(img.data.subarray(src, src + TILE * 4), dst)
    }
  }
}

const [west, , , north] = tileBoundsLngLat(nw.x, nw.y, ZOOM)
const [, south, east] = tileBoundsLngLat(se.x, se.y, ZOOM)
mkdirSync(outDir, { recursive: true })
const out = jpeg.encode({ data: canvas, width, height }, 85)
writeFileSync(resolve(outDir, 'guindulman-satellite.jpg'), out.data)
writeFileSync(
  resolve(outDir, 'guindulman-satellite.json'),
  JSON.stringify({ bounds: [west, south, east, north], projection: 'EPSG:3857', zoom: ZOOM, width, height, attribution: ATTRIBUTION }, null, 2),
)
console.log(`Wrote guindulman-satellite.jpg (${width}×${height}, ${(out.data.length / 1e6).toFixed(2)} MB) and its bounds.`)
