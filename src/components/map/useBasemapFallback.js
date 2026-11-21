import { useEffect, useState } from 'react'

const MAX_TILE_ERRORS = 3

/**
 * Watches the satellite tile layer. If tiles keep failing (≥3 errors since the last success) or none
 * arrive within `timeoutMs` (weak / no internet at the demo), reports satelliteAvailable = false
 * so the map can show the plain dark basemap. If a tile arrives later (slow first visit), it
 * switches back to true.
 * @param {import('leaflet').TileLayer | null} tileLayer
 * @param {{ timeoutMs?: number }} [opts]
 * @returns {{ satelliteAvailable: boolean }}
 */
export default function useBasemapFallback(tileLayer, { timeoutMs = 8000 } = {}) {
  const [satelliteAvailable, setSatelliteAvailable] = useState(true)

  useEffect(() => {
    if (!tileLayer) return undefined
    // Errors are counted since the last successful tile, so "cached tiles load, then the rest
    // fail" (demo-day with no internet) and mid-session drop-outs still raise the notice.
    let errorsSinceSuccess = 0
    let loaded = false
    const onError = () => {
      errorsSinceSuccess += 1
      if (errorsSinceSuccess >= MAX_TILE_ERRORS) setSatelliteAvailable(false)
    }
    const onLoad = () => {
      loaded = true
      errorsSinceSuccess = 0
      setSatelliteAvailable(true)
    }
    tileLayer.on('tileerror', onError)
    tileLayer.on('tileload', onLoad)
    const timer = setTimeout(() => {
      if (!loaded) setSatelliteAvailable(false)
    }, timeoutMs)
    return () => {
      clearTimeout(timer)
      tileLayer.off('tileerror', onError)
      tileLayer.off('tileload', onLoad)
    }
  }, [tileLayer, timeoutMs])

  return { satelliteAvailable }
}
