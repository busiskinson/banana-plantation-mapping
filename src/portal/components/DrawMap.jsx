import { useEffect, useRef, useState } from 'react'
import { polygon } from '@turf/turf'
import L from '../../components/map/leaflet.js'
import '@geoman-io/leaflet-geoman-free'
import '@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css'
import { COLORS, labelPoint, SATELLITE_TILES, satelliteLayerOptions, toLatLngBounds } from '../../components/map/mapStyle.js'
import { createBarangayLabel } from '../../components/map/barangayLabel.js'
import { areaHa } from '../../lib/gis/analysis.js'
import './DrawMap.css'

const ERROR_COLOR = '#e5654f'
const GUINDULMAN_BOUNDS = [124.38, 9.71, 124.54, 9.83]

function fieldStyle(hasError, selected) {
  return {
    color: selected ? COLORS.gold : hasError ? ERROR_COLOR : COLORS.line,
    weight: selected ? 3 : 2,
    fillColor: hasError ? ERROR_COLOR : COLORS.plantation,
    fillOpacity: 0.45,
  }
}

/** Area (ha) of the shape being drawn, once it has at least 3 corners. */
function draftArea(workingLayer) {
  const pts = workingLayer?.getLatLngs?.() ?? []
  if (pts.length < 3) return null
  const ring = pts.map((p) => [p.lng, p.lat])
  return areaHa(polygon([[...ring, ring[0]]]))
}

const toLatLngs = (geometry) => L.GeoJSON.coordsToLatLngs(geometry.coordinates, 1)

/**
 * Satellite map for drawing plantation fields (Leaflet-Geoman, its toolbar hidden — our buttons drive it).
 * @param {{
 *   boundaries: { municipality: object, barangays: object } | null,
 *   fields: Array<{ id: string, geometry: object, hasError: boolean }>,
 *   selectedId: string | null,
 *   drawing: boolean,
 *   undoSignal: number,   // increment to remove the last corner while drawing
 *   finishSignal: number, // increment to finish the shape being drawn
 *   onCreate: (geometry: object) => void,
 *   onEdit: (id: string, geometry: object) => void,
 *   onSelect: (id: string | null) => void,
 *   onDraftArea: (ha: number | null) => void,
 *   onDrawEnd?: () => void, // drawing stopped (finished, cancelled, or Geoman ended it — e.g. Undo past the first corner)
 * }} props
 */
export default function DrawMap({ boundaries, fields, selectedId, drawing, undoSignal, finishSignal, onCreate, onEdit, onSelect, onDraftArea, onDrawEnd }) {
  const ref = useRef(null)
  const [map, setMap] = useState(null)
  const layersRef = useRef(new Map()) // field id → Leaflet polygon
  const workingRef = useRef(null)
  const cb = useRef({ onCreate, onEdit, onSelect, onDraftArea, onDrawEnd })
  useEffect(() => {
    cb.current = { onCreate, onEdit, onSelect, onDraftArea, onDrawEnd }
  })

  // Map, satellite, boundaries + names, and Geoman events.
  useEffect(() => {
    let m
    try {
      m = L.map(ref.current, { attributionControl: false, zoomControl: false, zoomSnap: 0.25 })
      m.fitBounds(toLatLngBounds(GUINDULMAN_BOUNDS))
    } catch {
      return undefined
    }
    L.control.zoom({ position: 'topright' }).addTo(m)
    L.tileLayer(SATELLITE_TILES, satelliteLayerOptions()).addTo(m)
    if (boundaries) {
      L.geoJSON(boundaries.barangays, { interactive: false, pmIgnore: true, style: { color: COLORS.line, opacity: 0.5, weight: 1, fill: false } }).addTo(m)
      L.geoJSON(boundaries.municipality, { interactive: false, pmIgnore: true, style: { color: COLORS.gold, weight: 2, fill: false } }).addTo(m)
      for (const f of boundaries.barangays.features) {
        const [lng, lat] = labelPoint(f)
        L.marker([lat, lng], {
          interactive: false,
          keyboard: false,
          pmIgnore: true,
          icon: L.divIcon({ html: createBarangayLabel(f.properties.name, 0), className: 'barangay-label-icon', iconSize: null }),
        }).addTo(m)
      }
    }
    m.pm.setGlobalOptions({ snappable: false, continueDrawing: false })
    m.on('pm:drawstart', ({ workingLayer }) => {
      workingRef.current = workingLayer
      workingLayer.on('pm:vertexadded', () => cb.current.onDraftArea(draftArea(workingLayer)))
    })
    m.on('pm:drawend', () => {
      workingRef.current = null
      cb.current.onDraftArea(null)
      cb.current.onDrawEnd?.()
    })
    m.on('pm:create', (e) => {
      // Fields are drawn from props, so hand the shape up and drop Geoman's own copy.
      const geometry = e.layer.toGeoJSON().geometry
      e.layer.remove()
      cb.current.onCreate(geometry)
    })
    m.on('click', () => {
      if (!m.pm.globalDrawModeEnabled()) cb.current.onSelect(null)
    })
    // Stores the external Leaflet instance created above (sync with an external system).
    // oxlint-disable-next-line react/set-state-in-effect
    setMap(m)
    const layers = layersRef.current
    return () => {
      layers.clear()
      m.remove()
    }
  }, [boundaries])

  // Drawing mode on/off.
  useEffect(() => {
    if (!map) return
    if (drawing) map.pm.enableDraw('Polygon', { snappable: false, continueDrawing: false })
    else map.pm.disableDraw()
  }, [map, drawing])

  // Undo point / Finish (signals are counters; 0 = never pressed).
  useEffect(() => {
    if (!map || !undoSignal || !map.pm.Draw.Polygon.enabled()) return
    map.pm.Draw.Polygon._removeLastVertex()
    cb.current.onDraftArea(draftArea(workingRef.current))
  }, [map, undoSignal])
  useEffect(() => {
    if (!map || !finishSignal || !map.pm.Draw.Polygon.enabled()) return
    if ((workingRef.current?.getLatLngs().length ?? 0) >= 3) map.pm.Draw.Polygon._finishShape()
  }, [map, finishSignal])

  // Keep one polygon per field: add new, drop deleted, move only when the geometry really changed.
  useEffect(() => {
    if (!map) return
    const layers = layersRef.current
    const ids = new Set(fields.map((f) => f.id))
    for (const [id, layer] of layers) {
      if (!ids.has(id)) {
        layer.remove()
        layers.delete(id)
      }
    }
    for (const f of fields) {
      let layer = layers.get(f.id)
      if (!layer) {
        layer = L.polygon(toLatLngs(f.geometry), { className: 'drawn-field', ...fieldStyle(f.hasError, f.id === selectedId) }).addTo(map)
        layer.on('click', (e) => {
          if (map.pm.globalDrawModeEnabled()) return
          L.DomEvent.stopPropagation(e)
          cb.current.onSelect(f.id)
        })
        layer.on('pm:edit', () => {
          const geometry = layer.toGeoJSON().geometry
          if ((geometry.coordinates?.[0]?.length ?? 0) < 4) return // never report an emptied shape
          layer._fieldGeometry = geometry
          cb.current.onEdit(f.id, geometry)
        })
        layers.set(f.id, layer)
      } else if (JSON.stringify(layer._fieldGeometry) !== JSON.stringify(f.geometry)) {
        layer.setLatLngs(toLatLngs(f.geometry))
      }
      layer._fieldGeometry = f.geometry
      layer.setStyle(fieldStyle(f.hasError, f.id === selectedId))
    }
  }, [map, fields, selectedId])

  // Only the selected field shows its corners for dragging.
  useEffect(() => {
    if (!map) return
    for (const [id, layer] of layersRef.current) {
      if (id === selectedId && !drawing) {
        // Keep at least 3 corners: Geoman would otherwise empty and remove the field on right-click.
        if (!layer.pm.enabled()) layer.pm.enable({ allowSelfIntersection: true, removeLayerBelowMinVertexCount: false })
      } else if (layer.pm.enabled()) layer.pm.disable()
    }
  }, [map, fields, selectedId, drawing])

  return <div ref={ref} className="draw-map" role="application" aria-label="Map for drawing plantation fields" />
}
