// Pure maths for the homepage map card (Web Mercator, matching the baked satellite image).

const rad = (d) => (d * Math.PI) / 180
const mercY = (lat) => Math.log(Math.tan(Math.PI / 4 + rad(lat) / 2))

/**
 * Web Mercator projector into an SVG box that exactly covers the image bounds:
 * (west, north) → (0, 0) and (east, south) → (width, height).
 * @param {[number, number, number, number]} bounds [west, south, east, north]
 */
export function makeMercator([w, s, e, n], width, height) {
  const top = mercY(n)
  const span = top - mercY(s)
  return (lng, lat) => [((lng - w) / (e - w)) * width, ((top - mercY(lat)) / span) * height]
}

/** SVG path data for every ring of a Polygon / MultiPolygon feature. */
export function featurePath(feature, project) {
  const g = feature.geometry
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []
  return polys
    .flat()
    .map((ring) => 'M' + ring.map(([lng, lat]) => project(lng, lat).map((v) => v.toFixed(1)).join(',')).join('L') + 'Z')
    .join('')
}
