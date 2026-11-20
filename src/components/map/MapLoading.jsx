/** Overlay shown until boundary + plantation layers are on the map. */
export default function MapLoading({ error }) {
  return (
    <div className="map-loading" role={error ? 'alert' : 'status'}>
      {error ? (
        <p>{error}</p>
      ) : (
        <>
          <span className="map-loading__spinner" aria-hidden="true" />
          <p>Loading map data…</p>
        </>
      )}
    </div>
  )
}
