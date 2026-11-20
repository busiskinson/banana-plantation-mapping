import { useEffect, useRef } from 'react'
import { bbox } from '@turf/turf'
import maplibregl from '../../components/map/maplibre.js'
import { buildMapStyle, COLORS } from '../../components/map/mapStyle.js'
import './PreviewMap.css'

/**
 * Small map that shows uploaded polygons over the official boundaries.
 * Rows with errors are outlined in red so they are easy to find.
 * @param {{ boundaries: { municipality: object, barangays: object } | null,
 *           features: GeoJSON.FeatureCollection, errorIndexes?: number[], label?: string }} props
 */
export default function PreviewMap({ boundaries, features, errorIndexes = [], label = 'Preview of uploaded polygons' }) {
  const ref = useRef(null)
  const mapRef = useRef(null)
  const pending = useRef(null) // latest data to draw, applied once the style has loaded

  useEffect(() => {
    let map
    try {
      map = new maplibregl.Map({
        container: ref.current,
        style: buildMapStyle({ satellite: true }),
        attributionControl: false,
        dragRotate: false,
        bounds: [124.38, 9.71, 124.54, 9.83],
      })
    } catch {
      return undefined // no WebGL: the table below still lists every row
    }
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
    mapRef.current = map
    map.on('style.load', () => {
      if (boundaries) {
        map.addSource('municipality', { type: 'geojson', data: boundaries.municipality })
        map.addSource('barangays', { type: 'geojson', data: boundaries.barangays })
        map.addLayer({ id: 'barangay-lines', type: 'line', source: 'barangays', paint: { 'line-color': COLORS.line, 'line-opacity': 0.45, 'line-width': 1 } })
        map.addLayer({ id: 'municipality-outline', type: 'line', source: 'municipality', paint: { 'line-color': COLORS.gold, 'line-width': 2 } })
      }
      map.addSource('upload', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      map.addLayer({ id: 'upload-fill', type: 'fill', source: 'upload', paint: { 'fill-color': ['case', ['get', '_error'], '#e5654f', COLORS.plantation], 'fill-opacity': 0.45 } })
      map.addLayer({ id: 'upload-line', type: 'line', source: 'upload', paint: { 'line-color': ['case', ['get', '_error'], '#e5654f', '#f2f1ec'], 'line-width': 2 } })
      pending.current?.()
    })
    return () => {
      mapRef.current = null
      map.remove()
    }
  }, [boundaries])

  useEffect(() => {
    const errorSet = new Set(errorIndexes)
    const drawable = {
      type: 'FeatureCollection',
      features: features.features
        .map((f, i) => ({ ...f, properties: { _error: errorSet.has(i) } }))
        .filter((f) => f.geometry && /Polygon$/.test(f.geometry.type) && Math.abs(bbox(f)[0]) <= 180),
    }
    const apply = () => {
      const map = mapRef.current
      if (!map?.getSource('upload')) return
      map.getSource('upload').setData(drawable)
      if (drawable.features.length) map.fitBounds(bbox(drawable), { padding: 40, maxZoom: 16, duration: 0 })
    }
    pending.current = apply
    apply()
    return undefined
  }, [features, errorIndexes])

  return <div ref={ref} className="preview-map" role="img" aria-label={label} />
}
