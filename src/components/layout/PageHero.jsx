import { ChevronDown } from 'lucide-react'
import PhotoLayer from '../home/scenery/PhotoLayer.jsx'
import './PageHero.css'

/**
 * Photo header for an inner page, in the homepage's two-layer style: a photo behind (slower than the
 * page) and a cut-out banana leaf in front (faster). Parallax comes from useCinematicScroll on the page.
 *
 * @param {{
 *   photo: 'plantation' | 'aerial' | 'bunch' | 'leaves',
 *   eyebrow: string,
 *   title: string,
 *   lead?: string,
 *   credit?: string,
 *   cue?: { href: string, label: string },
 *   compact?: boolean,
 *   children?: import('react').ReactNode,
 * }} props
 *   compact: a shorter header, for a page whose real content (the map) should stay close.
 */
export default function PageHero({ photo, eyebrow, title, lead, credit, cue, compact = false, children }) {
  return (
    <header className={`page-hero${compact ? ' page-hero--compact' : ''}`} data-scene="hero">
      <div className="page-hero__scene" aria-hidden="true">
        <PhotoLayer name={photo} className="page-hero__photo" speed="0.3" eager />
        <div className="page-hero__grade" />
        <div className="page-hero__leafwrap" data-speed="1.3">
          <PhotoLayer name="leaf" className="page-hero__leaf" sizes="(max-width: 767px) 50vw, 26vw" eager />
        </div>
        <div className="page-hero__fade" />
      </div>

      <div className="container page-hero__content" data-hero-fade>
        <span className="page-hero__eyebrow">{eyebrow}</span>
        <h1 className="page-hero__title">{title}</h1>
        {lead && <p className="page-hero__lead">{lead}</p>}
        {children}
      </div>

      {credit && <p className="page-hero__credit">{credit}</p>}

      {cue && (
        <a href={cue.href} className="page-hero__cue">
          <span>{cue.label}</span>
          <ChevronDown size={18} aria-hidden="true" />
        </a>
      )}
    </header>
  )
}
