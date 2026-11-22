// Pure maths for the homepage 3D Guindulman (no Three.js here, so it is unit-testable).

const R = 6371008.8 // mean Earth radius, metres
const rad = (d) => (d * Math.PI) / 180

/**
 * lng/lat → local metres around the bbox centre (equirectangular; accurate enough for one
 * municipality, and keeps the tile's proportions right).
 * @param {[number, number, number, number]} bbox [west, south, east, north]
 */
export function makeProjector([w, s, e, n]) {
  const lng0 = (w + e) / 2
  const lat0 = (s + n) / 2
  const kx = rad(1) * R * Math.cos(rad(lat0))
  const ky = rad(1) * R
  return (lng, lat) => [(lng - lng0) * kx, (lat - lat0) * ky]
}

/** Inverse of makeProjector: local metres → [lng, lat]. */
export function makeUnprojector([w, s, e, n]) {
  const lng0 = (w + e) / 2
  const lat0 = (s + n) / 2
  const kx = rad(1) * R * Math.cos(rad(lat0))
  const ky = rad(1) * R
  return (x, y) => [lng0 + x / kx, lat0 + y / ky]
}

/** Outer rings of a Polygon / MultiPolygon feature, as [lng, lat] arrays. */
export function outerRings(feature) {
  const g = feature.geometry
  if (g.type === 'Polygon') return [g.coordinates[0]]
  if (g.type === 'MultiPolygon') return g.coordinates.map((p) => p[0])
  return []
}

const mercY = (lat) => Math.log(Math.tan(Math.PI / 4 + rad(lat) / 2))

/**
 * Texture coordinates of a point in the baked Web Mercator image (u: west→east, v: south→north).
 * @param {[number, number, number, number]} imageBounds [west, south, east, north]
 */
export function mercatorUV(lng, lat, [w, s, e, n]) {
  return [(lng - w) / (e - w), (mercY(lat) - mercY(s)) / (mercY(n) - mercY(s))]
}

/** Largest on-screen size (px) a model of the given width/height aspect can take in the viewport. */
export const fitScale = (width, height, aspect) => Math.min(width, height * aspect)

/**
 * Hero layout for a viewport: 'side' (text left, model right) only when it is at least 5:4 wide;
 * otherwise 'stacked' (text on top, model below). HeroSection.css uses the same rule
 * (`max-aspect-ratio: 5/4` or narrower than 768 px → stacked), so text and model never overlap.
 */
export const layoutMode = (width, height) => (width >= 768 && width / height >= 1.25 ? 'side' : 'stacked')
