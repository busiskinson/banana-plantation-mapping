import { useEffect, useRef, useState } from 'react'
import { bbox } from '@turf/turf'
import L from '../../components/map/leaflet.js'
import { COLORS, SATELLITE_TILES, satelliteLayerOptions, toLatLngBounds } from '../../components/map/mapStyle.js'
import './PreviewMap.css'

const ERROR_COLOR = '#e5654f'
const GUINDULMAN_BOUNDS = [124.38, 9.71, 124.54, 9.83]

/**
 * Small map that shows uploaded polygons over the official boundaries.
 * Rows with errors are outlined in red so they are easy to find.
 * @param {{ boundaries: { municipality: object, barangays: object } | null,
 *           features: GeoJSON.FeatureCollection, errorIndexes?: number[], label?: string }} props
 */
export default function PreviewMap({ boundaries, features, errorIndexes = [], label = 'Preview of uploaded polygons' }) {
  const ref = useRef(null)
  const [map, setMap] = useState(null)

  // Map + satellite + official boundaries.
  useEffect(() => {
    let m
    try {
      m = L.map(ref.current, { attributionControl: false, zoomControl: false, zoomSnap: 0.25 })
      m.fitBounds(toLatLngBounds(GUINDULMAN_BOUNDS))
    } catch {
      return undefined // the table below still lists every row
    }
    L.control.zoom({ position: 'topright' }).addTo(m)
    L.tileLayer(SATELLITE_TILES, satelliteLayerOptions()).addTo(m)
    if (boundaries) {
      L.geoJSON(boundaries.barangays, { interactive: false, style: { color: COLORS.line, opacity: 0.45, weight: 1, fill: false } }).addTo(m)
      L.geoJSON(boundaries.municipality, { interactive: false, style: { color: COLORS.gold, weight: 2, fill: false } }).addTo(m)
    }
    // Stores the external Leaflet instance created above (sync with an external system).
    // oxlint-disable-next-line react/set-state-in-effect
    setMap(m)
    return () => m.remove()
  }, [boundaries])

  // Uploaded polygons (redrawn when the file or its errors change).
  useEffect(() => {
    if (!map) return undefined
    const errorSet = new Set(errorIndexes)
    const drawable = {
      type: 'FeatureCollection',
      features: features.features
        .map((f, i) => ({ ...f, properties: { _error: errorSet.has(i) } }))
        .filter((f) => f.geometry && /Polygon$/.test(f.geometry.type) && Math.abs(bbox(f)[0]) <= 180),
    }
    const layer = L.geoJSON(drawable, {
      interactive: false,
      className: 'upload-area',
      style: (f) => ({
        fillColor: f.properties._error ? ERROR_COLOR : COLORS.plantation,
        fillOpacity: 0.45,
        color: f.properties._error ? ERROR_COLOR : COLORS.line,
        weight: 2,
      }),
    }).addTo(map)
    if (drawable.features.length) map.fitBounds(toLatLngBounds(bbox(drawable)), { padding: [40, 40], maxZoom: 16, animate: false })
    return () => layer.remove()
  }, [map, features, errorIndexes])

  return <div ref={ref} className="preview-map" role="img" aria-label={label} />
}
