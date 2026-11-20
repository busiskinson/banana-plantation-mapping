// MapLibre, configured once for the whole app.
// MapLibre derives its worker URL at runtime, which Vite cannot see. Let Vite bundle the worker
// explicitly (dev + production) and hand MapLibre the URL. Without it GeoJSON layers never render.
import * as maplibregl from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'

maplibregl.setWorkerUrl(maplibreWorkerUrl)

export default maplibregl
