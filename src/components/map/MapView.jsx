import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
// MapLibre derives its worker URL at runtime, which Vite cannot see. Let Vite bundle the worker
// explicitly (dev + production) and hand MapLibre the URL. Without it GeoJSON layers never render.
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { bbox } from '@turf/turf'
import { addDataLayers, BOHOL_BOUNDS, buildMapStyle, COLORS, labelPoint, LAYER_IDS } from './mapStyle.js'
import { resolveClick } from './mapInteractions.js'
import useBasemapFallback from './useBasemapFallback.js'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'

maplibregl.setWorkerUrl(maplibreWorkerUrl)

const LABEL_MIN_ZOOM = 12

const VIS_LAYERS = {
  municipality: [LAYER_IDS.municipalityOutline],
  barangays: [LAYER_IDS.barangayLines, LAYER_IDS.barangayFill],
  plantations: [
    LAYER_IDS.plantationFill,
    LAYER_IDS.plantationOutline,
    LAYER_IDS.plantationSelected,
    LAYER_IDS.plantationPoints,
  ],
}

/**
 * MapLibre wrapper. Owns the map instance; everything else is driven by props.
 * @param {{
 *   data: { municipality: object, barangays: object, plantations: object } | null,
 *   visibility: Record<string, boolean>,
 *   selection: { type: 'plantation' | 'barangay', id: string } | null,
 *   onSelect: (sel: { type: string, id: string } | null) => void,
 *   flyTarget: { bbox: number[], key: number } | null,
 *   onReady: () => void,
 *   onSatelliteStatus: (available: boolean) => void,
 *   onMapError: (message: string) => void,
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
  // Readiness is tied to a specific map instance, so a re-created map (React StrictMode
  // double-mount, hot reload) never inherits "ready" from a removed one.
  const [loadedMap, setLoadedMap] = useState(null)
  const [layersMap, setLayersMap] = useState(null)
  const styleLoaded = !!map && loadedMap === map
  const layersReady = !!map && layersMap === map
  const markersRef = useRef([])
  const popupRef = useRef(null)
  const reduced = usePrefersReducedMotion()
  const { satelliteAvailable } = useBasemapFallback(map)

  // Latest callbacks without re-binding map listeners.
  const cb = useRef({ onSelect, onReady, onSatelliteStatus, onMapError })
  useEffect(() => {
    cb.current = { onSelect, onReady, onSatelliteStatus, onMapError }
  })

  // Create the map once.
  useEffect(() => {
    let m
    try {
      m = new maplibregl.Map({
        container: containerRef.current,
        style: buildMapStyle({ satellite: true }),
        bounds: BOHOL_BOUNDS,
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
      })
    } catch (err) {
      // Typically no WebGL (old browser, disabled graphics acceleration). Show a message
      // instead of letting the error unmount the whole app.
      console.error(err)
      cb.current.onMapError?.(
        "This browser can't display the interactive map (WebGL is unavailable). Try another browser or enable hardware acceleration.",
      )
      return undefined
    }
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right')
    m.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left')
    // 'style.load' (not 'load'): add our layers as soon as the style is parsed instead of
    // waiting for every satellite tile — imagery can be slow or offline at the demo.
    m.on('style.load', () => setLoadedMap(m))
    // Barangay names overlap when zoomed out (e.g. on phones): only show them from zoom 12.
    const syncLabelZoom = () => m.getContainer().classList.toggle('labels-zoomed-out', m.getZoom() < LABEL_MIN_ZOOM)
    m.on('zoom', syncLabelZoom)
    m.on('style.load', syncLabelZoom)
    // Stores the external MapLibre instance created above (sync with an external system).
    // oxlint-disable-next-line react/set-state-in-effect
    setMap(m)
    return () => {
      markersRef.current.forEach((mk) => mk.remove())
      m.remove()
    }
  }, [])

  // Add data layers + labels once both the style and data are ready, then fly in.
  useEffect(() => {
    if (!map || !styleLoaded || !data || layersReady) return
    addDataLayers(map, data)
    markersRef.current = data.barangays.features.map((f) => {
      const el = document.createElement('div')
      el.className = 'barangay-label'
      el.textContent = f.properties.name
      return new maplibregl.Marker({ element: el }).setLngLat(labelPoint(f)).addTo(map)
    })

    map.on('click', (e) => {
      const plantVisible = map.getLayoutProperty(LAYER_IDS.plantationFill, 'visibility') !== 'none'
      const plantHits = plantVisible ? map.queryRenderedFeatures(e.point, { layers: [LAYER_IDS.plantationFill, LAYER_IDS.plantationPoints] }) : []
      const brgyHits = map.queryRenderedFeatures(e.point, { layers: [LAYER_IDS.barangayFill] })
      const sel = resolveClick(plantHits, brgyHits)
      popupRef.current?.remove()
      if (sel) {
        const props = (sel.type === 'plantation' ? plantHits : brgyHits)[0].properties
        const el = document.createElement('div')
        el.className = 'map-popup'
        const strong = document.createElement('strong')
        strong.textContent = sel.type === 'plantation' ? props.plantation_code : props.name
        el.append(strong)
        const small = document.createElement('span')
        small.textContent = sel.type === 'plantation' ? `Demonstration data · ${props.barangay}` : 'Barangay'
        el.append(small)
        popupRef.current = new maplibregl.Popup({ closeButton: false, offset: 8, className: 'map-popup-wrap' })
          .setLngLat(e.lngLat)
          .setDOMContent(el)
          .addTo(map)
      }
      cb.current.onSelect(sel)
    })
    for (const id of [LAYER_IDS.plantationFill, LAYER_IDS.plantationPoints, LAYER_IDS.barangayFill]) {
      map.on('mouseenter', id, () => (map.getCanvas().style.cursor = 'pointer'))
      map.on('mouseleave', id, () => (map.getCanvas().style.cursor = ''))
    }

    map.fitBounds(bbox(data.municipality), { padding: 48, duration: reduced ? 0 : 2500, essential: true })
    // Records that the external MapLibre instance now holds our layers (sync with an external system).
    // oxlint-disable-next-line react/set-state-in-effect
    setLayersMap(map)
    cb.current.onReady?.()
  }, [map, styleLoaded, data, layersReady, reduced])

  // Satellite fallback: hide the raster (stops failing requests) and reveal the dark base.
  useEffect(() => {
    cb.current.onSatelliteStatus?.(satelliteAvailable)
  }, [satelliteAvailable])

  // Layer visibility.
  useEffect(() => {
    if (!map || !layersReady) return
    for (const [key, ids] of Object.entries(VIS_LAYERS)) {
      for (const id of ids) map.setLayoutProperty(id, 'visibility', visibility[key] ? 'visible' : 'none')
    }
    // Keep requesting tiles even when they are failing: missing tiles already reveal the dark
    // background, and a later success lets the map recover on its own.
    const showSat = visibility.satellite
    if (map.getLayer(LAYER_IDS.satellite)) map.setLayoutProperty(LAYER_IDS.satellite, 'visibility', showSat ? 'visible' : 'none')
    markersRef.current.forEach((mk) => {
      mk.getElement().style.display = visibility.labels ? '' : 'none'
    })
  }, [map, layersReady, visibility])

  // Selection highlight.
  useEffect(() => {
    if (!map || !layersReady) return
    const selectedId = selection?.type === 'plantation' ? selection.id : ''
    map.setFilter(LAYER_IDS.plantationSelected, ['==', ['get', 'id'], selectedId])
    map.setPaintProperty(LAYER_IDS.plantationPoints, 'circle-stroke-color', [
      'case', ['==', ['get', 'id'], selectedId], COLORS.gold, COLORS.line,
    ])
    map.setPaintProperty(LAYER_IDS.plantationPoints, 'circle-stroke-width', [
      'case', ['==', ['get', 'id'], selectedId], 3, 1.5,
    ])
    map.removeFeatureState({ source: 'barangays' })
    if (selection?.type === 'barangay') map.setFeatureState({ source: 'barangays', id: selection.id }, { selected: true })
    if (!selection) popupRef.current?.remove()
  }, [map, layersReady, selection])

  // Fly to a search result.
  useEffect(() => {
    if (!map || !flyTarget) return
    map.fitBounds(flyTarget.bbox, { padding: 80, maxZoom: 16, duration: reduced ? 0 : 1200, essential: true })
  }, [map, flyTarget, reduced])

  return <div ref={containerRef} className="map-view" role="region" aria-label="Interactive map of Guindulman" />
}
