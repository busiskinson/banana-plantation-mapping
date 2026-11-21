import { useEffect, useRef, useState } from 'react'
import { bbox, pointOnFeature } from '@turf/turf'
import L from './leaflet.js'
import { createBarangayLabel } from './barangayLabel.js'
import { countByBarangay } from './varieties.js'
import {
  BOHOL_BOUNDS,
  barangayStyle,
  labelPoint,
  municipalityStyle,
  PANES,
  plantationDotStyle,
  plantationStyle,
  POINT_MAX_ZOOM,
  SATELLITE_TILES,
  satelliteLayerOptions,
  toLatLngBounds,
} from './mapStyle.js'
import useBasemapFallback from './useBasemapFallback.js'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'

const LABEL_MIN_ZOOM = 12
const MAP_ERROR = 'The interactive map could not be started.'
const toLatLng = ([lng, lat]) => [lat, lng]

/** Keep fitted areas clear of the floating search/layers/legend column on desktop (it is 320 px wide). */
function fitPadding(map, pad) {
  const desktop = map.getSize().x >= 768
  return { paddingTopLeft: [desktop ? 320 + 24 + pad : pad, pad], paddingBottomRight: [pad, pad] }
}

/** Small popup: a bold title and a muted line underneath. */
function popupElement(title, subtitle) {
  const el = document.createElement('div')
  el.className = 'map-popup'
  const strong = document.createElement('strong')
  strong.textContent = title
  const small = document.createElement('span')
  small.textContent = subtitle
  el.append(strong, small)
  return el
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
 * }} props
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
}) {
  const containerRef = useRef(null)
  const [map, setMap] = useState(null)
  const [tiles, setTiles] = useState(null)
  // Leaflet layer groups for the current map instance (null until the data is drawn).
  const [layers, setLayers] = useState(null)
  const popupRef = useRef(null)
  const reduced = usePrefersReducedMotion()
  const { satelliteAvailable } = useBasemapFallback(tiles)

  // Latest callbacks without re-binding map listeners.
  const cb = useRef({ onSelect, onReady, onSatelliteStatus, onMapError })
  useEffect(() => {
    cb.current = { onSelect, onReady, onSatelliteStatus, onMapError }
  })

  // Create the map once.
  useEffect(() => {
    let m
    try {
      // zoomSnap 0.25: fits the municipality as closely as before (whole-number zoom leaves it too big or small).
      m = L.map(containerRef.current, {
        zoomControl: false,
        attributionControl: false,
        minZoom: 8,
        maxZoom: 19,
        zoomSnap: 0.25,
        zoomDelta: 0.5,
      })
      m.fitBounds(toLatLngBounds(BOHOL_BOUNDS))
    } catch (err) {
      console.error(err)
      cb.current.onMapError?.(MAP_ERROR)
      return undefined
    }
    for (const { name, zIndex } of Object.values(PANES)) m.createPane(name).style.zIndex = String(zIndex)
    L.control.zoom({ position: 'bottomright' }).addTo(m)
    L.control.scale({ position: 'bottomleft', imperial: false }).addTo(m)
    const t = L.tileLayer(SATELLITE_TILES, satelliteLayerOptions()).addTo(m)
    // Barangay names overlap when zoomed out (e.g. on phones): only show them from zoom 12.
    const syncLabelZoom = () => m.getContainer().classList.toggle('labels-zoomed-out', m.getZoom() < LABEL_MIN_ZOOM)
    m.on('zoomend', syncLabelZoom)
    syncLabelZoom()
    m.on('click', () => {
      popupRef.current?.close()
      cb.current.onSelect(null)
    })
    // Stores the external Leaflet instances created above (sync with an external system).
    // oxlint-disable-next-line react/set-state-in-effect
    setMap(m)
    setTiles(t)
    return () => {
      m.remove()
    }
  }, [])

  // Draw boundaries, plantations, dots and labels once the data is ready, then fly in.
  useEffect(() => {
    if (!map || !data || layers?.map === map) return
    const openPopup = (latlng, title, subtitle) => {
      popupRef.current = L.popup({ closeButton: false, className: 'map-popup-wrap', offset: [0, -4] })
        .setLatLng(latlng)
        .setContent(popupElement(title, subtitle))
        .openOn(map)
    }
    const selectPlantation = (e, p) => {
      L.DomEvent.stopPropagation(e)
      openPopup(e.latlng, p.plantation_code, `Demonstration data · ${p.barangay}`)
      cb.current.onSelect({ type: 'plantation', id: p.id })
    }

    const barangays = L.geoJSON(data.barangays, {
      pane: PANES.barangays.name,
      className: 'barangay-area',
      style: () => barangayStyle(false),
      onEachFeature: (f, layer) =>
        layer.on('click', (e) => {
          L.DomEvent.stopPropagation(e)
          openPopup(e.latlng, f.properties.name, 'Barangay')
          cb.current.onSelect({ type: 'barangay', id: f.properties.psgc_code })
        }),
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
    if (!map || !layers) return undefined
    const show = (layer, on) => (on ? layer.addTo(map) : layer.remove())
    const syncDots = () => show(layers.dots, visibility.plantations && map.getZoom() < POINT_MAX_ZOOM)
    show(layers.barangays, visibility.barangays)
    show(layers.municipality, visibility.municipality)
    show(layers.plantations, visibility.plantations)
    show(layers.labels, visibility.labels)
    if (tiles) show(tiles, visibility.satellite)
    syncDots()
    map.on('zoomend', syncDots)
    return () => map.off('zoomend', syncDots)
  }, [map, layers, tiles, visibility])

  // Selection highlight.
  useEffect(() => {
    if (!layers) return
    const plantId = selection?.type === 'plantation' ? selection.id : null
    const brgyId = selection?.type === 'barangay' ? selection.id : null
    layers.barangays.eachLayer((l) => l.setStyle(barangayStyle(l.feature.properties.psgc_code === brgyId)))
    layers.plantations.eachLayer((l) => {
      const on = l.feature.properties.id === plantId
      l.setStyle(plantationStyle(l.feature, on))
      if (on && l._map) l.bringToFront()
    })
    layers.dots.eachLayer((d) => d.setStyle(plantationDotStyle(d.feature, d.feature.properties.id === plantId)))
    if (!selection) popupRef.current?.close()
  }, [layers, selection])

  // Fly to a search result.
  useEffect(() => {
    if (!map || !flyTarget) return
    map.flyToBounds(toLatLngBounds(flyTarget.bbox), { ...fitPadding(map, 80), maxZoom: 16, duration: 1.2, animate: !reduced })
  }, [map, flyTarget, reduced])

  return <div ref={containerRef} className="map-view" role="region" aria-label="Interactive map of Guindulman" />
}
