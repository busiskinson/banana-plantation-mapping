import { useEffect, useState } from 'react'

const MAX_TILE_ERRORS = 3

/**
 * Watches the satellite source. If tiles keep failing (≥3 errors since the last success) or none
 * arrive within `timeoutMs` (weak / no internet at the demo), reports satelliteAvailable = false
 * so the map can show the plain dark basemap. If a tile arrives later (slow first visit), it
 * switches back to true.
 * @param {import('maplibre-gl').Map | null} map
 * @param {{ timeoutMs?: number }} [opts]
 * @returns {{ satelliteAvailable: boolean }}
 */
export default function useBasemapFallback(map, { timeoutMs = 8000 } = {}) {
  const [satelliteAvailable, setSatelliteAvailable] = useState(true)

  useEffect(() => {
    if (!map) return undefined
    // Errors are counted since the last successful tile, so "cached tiles load, then the rest
    // fail" (demo-day with no internet) and mid-session drop-outs still raise the notice.
    let errorsSinceSuccess = 0
    let loaded = false
    const onError = (e) => {
      if (e?.sourceId !== 'satellite') return
      errorsSinceSuccess += 1
      if (errorsSinceSuccess >= MAX_TILE_ERRORS) setSatelliteAvailable(false)
    }
    const onData = (e) => {
      if (e?.sourceId !== 'satellite' || !e.tile) return
      loaded = true
      errorsSinceSuccess = 0
      setSatelliteAvailable(true)
    }
    map.on('error', onError)
    map.on('data', onData)
    const timer = setTimeout(() => {
      if (!loaded) setSatelliteAvailable(false)
    }, timeoutMs)
    return () => {
      clearTimeout(timer)
      map.off('error', onError)
      map.off('data', onData)
    }
  }, [map, timeoutMs])

  return { satelliteAvailable }
}
