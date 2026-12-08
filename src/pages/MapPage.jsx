import { useEffect, useMemo, useRef, useState } from 'react'
import { WifiOff } from 'lucide-react'
import SiteHeader from '../components/layout/SiteHeader.jsx'
import PageHero from '../components/layout/PageHero.jsx'
import { PHOTOS } from '../components/home/scenery/photos.js'
import useCinematicScroll from '../hooks/useCinematicScroll.js'
import DemoDataBadge from '../components/DemoDataBadge.jsx'
import MapView from '../components/map/MapView.jsx'
import MapSearch from '../components/map/MapSearch.jsx'
import LayerPanel from '../components/map/LayerPanel.jsx'
import MapLegend from '../components/map/MapLegend.jsx'
import InfoPanel from '../components/map/InfoPanel.jsx'
import GisToolsCard from '../components/map/GisToolsCard.jsx'
import MeasureChip from '../components/map/MeasureChip.jsx'
import { barangayMeasurements, plantationMeasurements } from '../lib/gis/selectionMeasurements.js'
import MapLoading from '../components/map/MapLoading.jsx'
import { BOUNDARY_ATTRIBUTION, SATELLITE_ATTRIBUTION } from '../components/map/mapStyle.js'
import { getBoundaries } from '../services/map-service.js'
import { getPublicPlantations } from '../services/plantation-service.js'
import './MapPage.css'

const DEFAULT_VISIBILITY = { plantations: true, municipality: true, barangays: true, labels: true, satellite: true }

export default function MapPage() {
  const scope = useRef(null)
  useCinematicScroll(scope)
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [ready, setReady] = useState(false)
  const [visibility, setVisibility] = useState(DEFAULT_VISIBILITY)
  const [selection, setSelection] = useState(null)
  const [flyTarget, setFlyTarget] = useState(null)
  const [satelliteAvailable, setSatelliteAvailable] = useState(true)
  const [measureMode, setMeasureMode] = useState(false)
  const [measure, setMeasure] = useState({})
  const [cursor, setCursor] = useState(null)

  // Entering measure mode clears the selection; leaving clears the measurement.
  const toggleMeasure = () => {
    setSelection(null)
    setMeasure({})
    setMeasureMode((on) => !on)
  }

  // Esc leaves measure mode.
  useEffect(() => {
    if (!measureMode) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setMeasureMode(false)
        setMeasure({})
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [measureMode])

  useEffect(() => {
    let alive = true
    Promise.all([getBoundaries(), getPublicPlantations()])
      .then(([b, plantations]) => alive && setData({ ...b, plantations }))
      .catch((e) => alive && setError(`Could not load map data: ${e.message}`))
    return () => {
      alive = false
    }
  }, [])

  const selected = useMemo(() => {
    if (!selection || !data) return null
    if (selection.type === 'plantation') {
      const feature = data.plantations.features.find((f) => f.properties.id === selection.id)
      if (!feature) return null
      const home = data.barangays.features.find((b) => b.properties.psgc_code === feature.properties.barangay_psgc)
      return {
        type: 'plantation',
        feature,
        measurements: plantationMeasurements(feature, home),
      }
    }
    const feature = data.barangays.features.find((f) => f.properties.psgc_code === selection.id)
    if (!feature) return null
    const inBarangay = data.plantations.features.filter((f) => f.properties.barangay_psgc === selection.id)
    return {
      type: 'barangay',
      feature,
      plantationCount: inBarangay.length,
      areas: inBarangay
        .map((f) => f.properties)
        .sort((a, b) => a.plantation_code.localeCompare(b.plantation_code)),
      // The whole sample layer is demo data, so a count of it is demo-derived even when zero.
      countIsDemo: data.plantations.features.some((f) => f.properties.is_demo),
      measurements: barangayMeasurements(feature, data.barangays),
    }
  }, [selection, data])

  const hasDemo = data?.plantations.features.some((f) => f.properties.is_demo) ?? true

  return (
    <div className="map-page cinema" ref={scope}>
      <SiteHeader overlay />
      <PageHero
        compact
        photo="aerial"
        eyebrow="Live GIS map · Guindulman, Bohol"
        title="Guindulman GIS Map Viewer"
        lead="Barangay boundaries, banana plantation areas and Sentinel-2 imagery — search a place, switch layers, measure distances and areas."
        credit={`Illustrative photo: ${PHOTOS.aerial.credit}. Not Guindulman.`}
        cue={{ href: '#main', label: 'Open the map' }}
      />
      {/* The map fills the screen below the header. The page scrolls above it, so the mouse wheel
          scrolls until the map is clicked (wheelZoomOnClick), then zooms the map. */}
      <main className="map-page__main" id="main">
        <MapView
          wheelZoomOnClick
          data={data}
          visibility={visibility}
          selection={selection}
          onSelect={setSelection}
          flyTarget={flyTarget}
          onReady={() => setReady(true)}
          onSatelliteStatus={setSatelliteAvailable}
          onMapError={setError}
          measureMode={measureMode}
          onMeasure={setMeasure}
          onCursor={setCursor}
        />

        {measureMode && (
          <div className="map-page__measure">
            <MeasureChip state={measure} onExit={toggleMeasure} />
          </div>
        )}

        {hasDemo && (
          <div className="map-page__banner">
            <DemoDataBadge variant="banner" />
          </div>
        )}

        <div className="map-page__tools">
          {data && (
            <MapSearch
              data={data}
              onSelect={(r) => {
                setSelection({ type: r.type, id: r.id })
                setFlyTarget({ bbox: r.bbox, key: Date.now() })
              }}
            />
          )}
          <LayerPanel
            visibility={visibility}
            onToggle={(k) => setVisibility((v) => ({ ...v, [k]: !v[k] }))}
            satelliteAvailable={satelliteAvailable}
            tools={
              <GisToolsCard
                municipality={data?.municipality}
                barangayCount={data?.barangays.features.length ?? 0}
                measureMode={measureMode}
                onToggleMeasure={toggleMeasure}
                embedded
              />
            }
          />
          <div className="map-page__gis-tools">
            <GisToolsCard
              municipality={data?.municipality}
              barangayCount={data?.barangays.features.length ?? 0}
              cursor={cursor}
              measureMode={measureMode}
              onToggleMeasure={toggleMeasure}
            />
          </div>
          {/* Same column as search + layers, so the legend can never slide underneath them. */}
          <div className="map-page__legend">
            <MapLegend visibility={visibility} satelliteAvailable={satelliteAvailable} />
          </div>
        </div>

        {!satelliteAvailable && visibility.satellite && (
          <p className="map-card map-page__offline" role="status">
            <WifiOff size={14} aria-hidden="true" /> Satellite imagery unavailable offline
          </p>
        )}

        <InfoPanel selection={selected} onClose={() => setSelection(null)} />

        <div className="map-page__credits">
          <span>{BOUNDARY_ATTRIBUTION}</span>
          {visibility.satellite && <span>Imagery: {SATELLITE_ATTRIBUTION}</span>}
          <span>Map: Leaflet</span>
        </div>

        {(!ready || error) && <MapLoading error={error} />}
      </main>
    </div>
  )
}
