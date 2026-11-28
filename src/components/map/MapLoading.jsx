/** Overlay shown until boundary + plantation layers are on the map: placeholders where the panels go. */
export default function MapLoading({ error }) {
  if (error) {
    return (
      <div className="map-loading" role="alert">
        <p className="notice notice--error map-loading__card">{error}</p>
      </div>
    )
  }
  return (
    <div className="map-loading" role="status">
      <div className="map-loading__skeleton" aria-hidden="true">
        <span className="skeleton map-loading__block map-loading__block--search" />
        <span className="skeleton map-loading__block map-loading__block--layers" />
        <span className="skeleton map-loading__block map-loading__block--legend" />
      </div>
      <div className="map-loading__card">
        <span className="spinner" aria-hidden="true" />
        <p>Loading map data…</p>
      </div>
    </div>
  )
}
