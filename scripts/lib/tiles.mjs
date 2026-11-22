// Web Mercator (XYZ) tile maths, used to fetch and place satellite tiles.

/** Tile containing a lng/lat point at zoom z. */
export function lngLatToTile(lng, lat, z) {
  const n = 2 ** z
  const latRad = (lat * Math.PI) / 180
  return {
    x: Math.floor(((lng + 180) / 360) * n),
    y: Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n),
  }
}

const tileLat = (y, n) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI

/** [west, south, east, north] of tile (x, y) at zoom z. */
export function tileBoundsLngLat(x, y, z) {
  const n = 2 ** z
  return [(x / n) * 360 - 180, tileLat(y + 1, n), ((x + 1) / n) * 360 - 180, tileLat(y, n)]
}
