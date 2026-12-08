import { useEffect, useRef, useState } from 'react'
import { bbox, pointOnFeature } from '@turf/turf'
import L from './leaflet.js'
import { createBarangayLabel } from './barangayLabel.js'
import { countByBarangay } from './varieties.js'
import {
  BOHOL_BOUNDS,
  barangayStyle,
  COLORS,
  labelPoint,
  municipalityStyle,
  PANES,
  plantationDotStyle,
  plantationStyle,
  SATELLITE_TILES,
  satelliteLayerOptions,
  toLatLngBounds,
} from './mapStyle.js'
import useBasemapFallback from './useBasemapFallback.js'
import { isLiveMap, syncVisibility } from './syncVisibility.js'
import { popupContent } from './popupContent.js'
import { barangayAt } from '../../lib/gis/analysis.js'
import { nextMeasure } from '../../lib/gis/measure.js'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'

const LABEL_MIN_ZOOM = 12
const MAP_ERROR = 'The interactive map could not be started.'
const toLatLng = ([lng, lat]) => [lat, lng]

/** Keep fitted areas clear of the floating search/layers/legend column on desktop (it is 320 px wide). */
function fitPadding(map, pad) {
  const desktop = map.getSize().x >= 768
  return { paddingTopLeft: [desktop ? 320 + 24 + pad : pad, pad], paddingBottomRight: [pad, pad] }
}

/**
 * Leaflet wrapper. Owns the map instance; everything else is driven by props.
 * @param {{
 *   data: { municipality: object, barangays: object, plantations: object } | null,
 *   visibility: Record<string, boolean>,
 *   selection: { type: 'plantation' | 'barangay', id: string } | null,
 *   onSelect: (sel: { type: string, id: string } | null) => void,
 *   flyTarget: { bbox: number[], key: number } | null,
 *   onReady?: () => void,
 *   onSatelliteStatus?: (available: boolean) => void,
 *   onMapError?: (message: string) => void,
 *   measureMode?: boolean,
 *   onMeasure?: (state: { a?: number[], b?: number[] }) => void,
 *   onCursor?: (latlng: { lat: number, lng: number } | null) => void,
 *   wheelZoomOnClick?: boolean,
 * }} props
 *   wheelZoomOnClick: for a map inside a scrolling page — the mouse wheel scrolls the page until the
 *   map is clicked, and does so again once the pointer leaves the map. On touch screens one-finger
 *   panning likewise scrolls the page until the map is tapped.
 */
export default function MapView({
  data,
  visibility,
  selection,
  onSelect,
  flyTarget,
  onReady,
  onSatelliteStatus,
  onMapError,
  measureMode = false,
  onMeasure,
  onCursor,
  wheelZoomOnClick = false,
}) {
  const containerRef = useRef(null)
  const [map, setMap] = useState(null)
  const [tiles, setTiles] = useState(null)
  // Leaflet layer groups for the current map instance (null until the data is drawn).
  const [layers, setLayers] = useState(null)
  const popupRef = useRef(null)
  const selectedBrgyRef = useRef(null)
  const hoverBrgyRef = useRef(null)
  // Measuring lives in refs so Leaflet's handlers (bound once) always see the current mode.
  const measuringRef = useRef(false)
  const measureRef = useRef({ state: {}, layer: null })
  const dataRef = useRef(data)
  dataRef.current = data
  const reduced = usePrefersReducedMotion()
  const { satelliteAvailable } = useBasemapFallback(tiles)

  // Latest callbacks without re-binding map listeners.
  const cb = useRef({ onSelect, onReady, onSatelliteStatus, onMapError, onMeasure, onCursor })
  useEffect(() => {
    cb.current = { onSelect, onReady, onSatelliteStatus, onMapError, onMeasure, onCursor }
  })

  // Create the map once.
  useEffect(() => {
    let m
    // Touch screens: a map that grabs every swipe would trap the visitor half-way down the page.
    const touchFirst = wheelZoomOnClick && window.matchMedia?.('(pointer: coarse)').matches
    try {
      // zoomSnap 0.25: fits the municipality as closely as before (whole-number zoom leaves it too big or small).
      m = L.map(containerRef.current, {
        zoomControl: false,
        attributionControl: false,
        minZoom: 8,
        maxZoom: 19,
        zoomSnap: 0.25,
        zoomDelta: 0.5,
        scrollWheelZoom: !wheelZoomOnClick,
        dragging: !touchFirst,
      })
      m.fitBounds(toLatLngBounds(BOHOL_BOUNDS))
    } catch (err) {
      console.error(err)
      cb.current.onMapError?.(MAP_ERROR)
      return undefined
    }
    for (const { name, zIndex } of Object.values(PANES)) m.createPane(name).style.zIndex = String(zIndex)
    L.control.zoom({ position: 'bottomright' }).addTo(m)
    if (wheelZoomOnClick) {
      m.on('click focus', () => {
        m.scrollWheelZoom.enable()
        m.dragging.enable()
      })
      m.on('mouseout blur', () => m.scrollWheelZoom.disable())
    }
    L.control.scale({ position: 'bottomleft', imperial: false }).addTo(m)
    const t = L.tileLayer(SATELLITE_TILES, satelliteLayerOptions()).addTo(m)
    // Barangay names overlap when zoomed out (e.g. on phones): only show them from zoom 12.
    const syncLabelZoom = () => m.getContainer().classList.toggle('labels-zoomed-out', m.getZoom() < LABEL_MIN_ZOOM)
    m.on('zoomend', syncLabelZoom)
    syncLabelZoom()
    // Distance measuring: dashed line + end points on their own pane.
    const measureLayer = L.layerGroup().addTo(m)
    measureRef.current = { state: {}, layer: measureLayer }
    m.on('click', (e) => {
      if (measuringRef.current) return measureClick(m, e.latlng)
      // A click outside every plantation/barangay: show where it is, clear the selection.
      openPopup(m, e.latlng, { title: 'Point', kind: 'point' })
      cb.current.onSelect(null)
    })
    // Pointer coordinates for the GIS tools card, at most once per frame.
    let frame = 0
    m.on('mousemove', (e) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => cb.current.onCursor?.({ lat: e.latlng.lat, lng: e.latlng.lng }))
    })
    m.on('mouseout', () => {
      cancelAnimationFrame(frame)
      cb.current.onCursor?.(null)
    })
    // Stores the external Leaflet instances created above (sync with an external system).
    // oxlint-disable-next-line react/set-state-in-effect
    setMap(m)
    setTiles(t)
    return () => {
      cancelAnimationFrame(frame)
      m.remove()
    }
    // openPopup / measureClick only use refs, so binding them once is correct.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** Popup for a click: coordinates + which barangay the point falls in (point-in-polygon). */
  function openPopup(m, latlng, { title, subtitle, kind }) {
    const brgys = dataRef.current?.barangays
    const inside = brgys ? barangayAt([latlng.lng, latlng.lat], brgys) : null
    popupRef.current = L.popup({ closeButton: false, className: 'map-popup-wrap', offset: [0, -4], kind })
      .setLatLng(latlng)
      .setContent(popupContent({ title, subtitle, lat: latlng.lat, lng: latlng.lng, barangayName: inside?.properties.name ?? null }))
      .openOn(m)
  }

  /** One measuring click: A, then B (dashed line), then a new A. */
  function measureClick(m, latlng) {
    const ref = measureRef.current
    ref.state = nextMeasure(ref.state, [latlng.lng, latlng.lat])
    ref.layer.clearLayers()
    const pts = [ref.state.a, ref.state.b].filter(Boolean).map(toLatLng)
    for (const p of pts) {
      L.circleMarker(p, { pane: PANES.measure.name, radius: 5, color: COLORS.line, weight: 2, fillColor: COLORS.gold, fillOpacity: 1, interactive: false }).addTo(ref.layer)
    }
    if (pts.length === 2) {
      L.polyline(pts, { pane: PANES.measure.name, className: 'measure-line', color: COLORS.line, weight: 2.5, dashArray: '6 6', interactive: false }).addTo(ref.layer)
    }
    cb.current.onMeasure?.(ref.state)
  }

  // Draw boundaries, plantations, dots and labels once the data is ready, then fly in.
  useEffect(() => {
    if (!isLiveMap(map) || !data || layers?.map === map) return
    // In measure mode a click on a feature is just another measuring point.
    const measuring = (e) => {
      if (!measuringRef.current) return false
      L.DomEvent.stopPropagation(e)
      measureClick(map, e.latlng)
      return true
    }
    const selectPlantation = (e, p) => {
      if (measuring(e)) return
      L.DomEvent.stopPropagation(e)
      openPopup(map, e.latlng, { title: p.plantation_code, subtitle: `Demonstration data · ${p.barangay}`, kind: 'feature' })
      cb.current.onSelect({ type: 'plantation', id: p.id })
    }

    const barangays = L.geoJSON(data.barangays, {
      pane: PANES.barangays.name,
      className: 'barangay-area',
      style: () => barangayStyle(false),
      onEachFeature: (f, layer) => {
        layer.on('click', (e) => {
          if (measuring(e)) return
          L.DomEvent.stopPropagation(e)
          openPopup(map, e.latlng, { title: f.properties.name, subtitle: 'Barangay', kind: 'feature' })
          cb.current.onSelect({ type: 'barangay', id: f.properties.psgc_code })
        })
        // Hover feedback; the selected barangay keeps its selected fill (read from a ref: handlers bind once).
        // Touch-only screens get no hover: a tap fires mouseover but no mouseout, which left an edge behind.
        if (window.matchMedia?.('(hover: none)').matches) return
        const id = f.properties.psgc_code
        const isSelected = () => selectedBrgyRef.current === id
        layer.on('mouseover', () => {
          hoverBrgyRef.current = id
          layer.setStyle(barangayStyle(isSelected(), true))
        })
        layer.on('mouseout', () => {
          if (hoverBrgyRef.current === id) hoverBrgyRef.current = null
          layer.setStyle(barangayStyle(isSelected(), false))
        })
      },
    })
    const municipality = L.geoJSON(data.municipality, { pane: PANES.municipality.name, style: municipalityStyle, interactive: false })
    const plantations = L.geoJSON(data.plantations, {
      pane: PANES.plantations.name,
      className: 'plantation-area',
      style: (f) => plantationStyle(f, false),
      onEachFeature: (f, layer) => layer.on('click', (e) => selectPlantation(e, f.properties)),
    })
    const dots = L.layerGroup(
      data.plantations.features.map((f) => {
        const dot = L.circleMarker(toLatLng(pointOnFeature(f).geometry.coordinates), {
          pane: PANES.dots.name,
          className: 'plantation-dot',
          ...plantationDotStyle(f, false),
        }).on('click', (e) => selectPlantation(e, f.properties))
        dot.feature = f // used by the selection highlight
        return dot
      }),
    )
    const counts = countByBarangay(data.plantations.features)
    const labels = L.layerGroup(
      data.barangays.features.map((f) =>
        L.marker(toLatLng(labelPoint(f)), {
          pane: PANES.labels.name,
          interactive: false,
          keyboard: false,
          icon: L.divIcon({
            html: createBarangayLabel(f.properties.name, counts[f.properties.psgc_code]),
            className: 'barangay-label-icon',
            iconSize: null,
          }),
        }),
      ),
    )

    map.flyToBounds(toLatLngBounds(bbox(data.municipality)), { ...fitPadding(map, 48), duration: 2.5, animate: !reduced })
    // Records that the Leaflet map now holds our layers (sync with an external system).
    // oxlint-disable-next-line react/set-state-in-effect
    setLayers({ map, barangays, municipality, plantations, dots, labels })
    cb.current.onReady?.()
  }, [map, data, layers, reduced])

  // Report satellite availability (the dark container background shows through when tiles fail).
  useEffect(() => {
    cb.current.onSatelliteStatus?.(satelliteAvailable)
  }, [satelliteAvailable])

  // Layer visibility (+ dots only when zoomed out, so tiny plantations stay findable).
  useEffect(() => {
    // A hot reload re-runs this after the old map was removed: skip until the new map exists.
    if (!isLiveMap(map) || !layers) return undefined
    const sync = () => syncVisibility(map, layers, tiles, visibility)
    sync()
    map.on('zoomend', sync)
    return () => map.off('zoomend', sync)
  }, [map, layers, tiles, visibility])

  // Selection highlight.
  useEffect(() => {
    if (!layers || !isLiveMap(layers.map)) return
    const plantId = selection?.type === 'plantation' ? selection.id : null
    const brgyId = selection?.type === 'barangay' ? selection.id : null
    selectedBrgyRef.current = brgyId
    layers.barangays.eachLayer((l) => {
      const id = l.feature.properties.psgc_code
      l.setStyle(barangayStyle(id === brgyId, id === hoverBrgyRef.current))
    })
    layers.plantations.eachLayer((l) => {
      const on = l.feature.properties.id === plantId
      l.setStyle(plantationStyle(l.feature, on))
      if (on && l._map) l.bringToFront()
    })
    layers.dots.eachLayer((d) => d.setStyle(plantationDotStyle(d.feature, d.feature.properties.id === plantId)))
    // Closing the details panel closes its feature popup (a plain point popup stays open).
    if (!selection && popupRef.current?.options.kind === 'feature') popupRef.current.close()
  }, [layers, selection])

  // Measure mode on/off: entering closes popups; leaving removes the line and points.
  useEffect(() => {
    measuringRef.current = measureMode
    if (!isLiveMap(map)) return
    map.getContainer().classList.toggle('is-measuring', measureMode)
    popupRef.current?.close()
    measureRef.current.state = {}
    measureRef.current.layer?.clearLayers()
  }, [map, measureMode])

  // Fly to a search result.
  useEffect(() => {
    if (!isLiveMap(map) || !flyTarget) return
    map.flyToBounds(toLatLngBounds(flyTarget.bbox), { ...fitPadding(map, 80), maxZoom: 16, duration: 1.2, animate: !reduced })
  }, [map, flyTarget, reduced])

  return <div ref={containerRef} className="map-view" role="region" aria-label="Interactive map of Guindulman" />
}
