import { useMemo } from 'react'

/**
 * Lightweight SVG outline of the official barangay boundaries (no map library needed).
 * Simple equirectangular projection corrected for latitude — fine at municipal scale.
 * @param {{ municipality: GeoJSON.FeatureCollection, barangays: GeoJSON.FeatureCollection, width?: number }} props
 */
export default function BoundarySketch({ municipality, barangays, width = 520 }) {
  const { paths, outline, height } = useMemo(() => {
    const rings = (f) =>
      f.geometry.type === 'Polygon' ? f.geometry.coordinates : f.geometry.coordinates.flat()
    const all = municipality.features.flatMap(rings).flat()
    const xs = all.map((c) => c[0])
    const ys = all.map((c) => c[1])
    const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const k = Math.cos(((minY + maxY) / 2) * (Math.PI / 180))
    const pad = 8
    const scale = (width - pad * 2) / ((maxX - minX) * k)
    const h = Math.round((maxY - minY) * scale + pad * 2)
    const toPath = (f) =>
      rings(f)
        .map(
          (ring) =>
            'M' +
            ring
              .map(([x, y]) => `${((x - minX) * k * scale + pad).toFixed(1)},${((maxY - y) * scale + pad).toFixed(1)}`)
              .join('L') +
            'Z',
        )
        .join('')
    return {
      paths: barangays.features.map((f) => ({ name: f.properties.name, d: toPath(f) })),
      outline: municipality.features.map(toPath).join(''),
      height: h,
    }
  }, [municipality, barangays, width])

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="boundary-sketch"
      role="img"
      aria-label={`Outline of Guindulman and its ${paths.length} barangays (NAMRIA / PSA boundaries)`}
    >
      {paths.map((p) => (
        <path key={p.name} d={p.d} className="boundary-sketch__barangay">
          <title>{p.name}</title>
        </path>
      ))}
      <path d={outline} className="boundary-sketch__outline" />
    </svg>
  )
}
