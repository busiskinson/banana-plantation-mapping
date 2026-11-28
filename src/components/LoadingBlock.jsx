/**
 * Skeleton placeholder while data loads. Screen readers hear "Loading…"; the bars are decorative.
 * @param {{ rows?: number, variant?: 'lines' | 'cards' }} props
 */
export default function LoadingBlock({ rows = 3, variant = 'lines' }) {
  return (
    <div role="status" className={`loading-block loading-block--${variant}`}>
      <span className="visually-hidden">Loading…</span>
      {Array.from({ length: rows }, (_, i) => (
        <span key={i} className="skeleton loading-block__item" aria-hidden="true" />
      ))}
    </div>
  )
}
