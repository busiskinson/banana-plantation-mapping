import { POINT_MAX_ZOOM } from './mapStyle.js'

/** False once map.remove() has run (Leaflet empties its panes but keeps other state). */
export const isLiveMap = (map) => !!map?.getPane?.('mapPane')

/**
 * Show/hide the data layers and satellite tiles to match the layer toggles.
 * Plantation dots only appear when zoomed out (tiny plantations stay findable).
 */
export function syncVisibility(map, layers, tiles, visibility) {
  if (!isLiveMap(map)) return
  const show = (layer, on) => (on ? layer.addTo(map) : layer.remove())
  show(layers.barangays, visibility.barangays)
  show(layers.municipality, visibility.municipality)
  show(layers.plantations, visibility.plantations)
  show(layers.labels, visibility.labels)
  if (tiles) show(tiles, visibility.satellite)
  show(layers.dots, visibility.plantations && map.getZoom() < POINT_MAX_ZOOM)
}
