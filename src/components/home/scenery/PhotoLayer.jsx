import { photoSrc, photoSrcSet } from './photos.js'
import './PhotoLayer.css'

/**
 * One decorative photo layer. `speed` feeds useCinematicScroll (1 = moves with the page, lower = farther).
 * @param {{ name: keyof PHOTOS, className?: string, speed?: string, zoom?: string, sizes?: string,
 *   eager?: boolean }} props eager: above the fold (loads first, no lazy loading)
 */
export default function PhotoLayer({ name, className = '', speed, zoom, sizes = '100vw', eager = false }) {
  return (
    <img
      className={`photo-layer ${className}`}
      src={photoSrc(name)}
      srcSet={photoSrcSet(name)}
      sizes={sizes}
      alt=""
      aria-hidden="true"
      draggable="false"
      decoding="async"
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
      data-speed={speed}
      data-zoom={zoom}
    />
  )
}
