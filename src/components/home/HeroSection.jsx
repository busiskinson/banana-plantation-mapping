import { Link } from 'react-router-dom'
import { ChevronDown, Leaf, MapPinned, Satellite, ScanSearch, ShieldCheck, Sprout } from 'lucide-react'
import PhotoLayer from './scenery/PhotoLayer.jsx'
import './HeroSection.css'

const STRENGTHS = [
  { icon: Satellite, text: 'Sentinel-2 imagery' },
  { icon: ScanSearch, text: 'GIS analysis' },
  { icon: ShieldCheck, text: 'Verified data' },
  { icon: Sprout, text: 'Agricultural planning' },
]

/**
 * Full-screen photographic hero in two layers: the banana plantation behind, and real banana leaves
 * (cut-out photo) framing it in front. The leaves move faster than the page, the plantation slower.
 */
export default function HeroSection() {
  return (
    <section className="hero" data-scene="hero" aria-labelledby="hero-title">
      <div className="hero__scene" aria-hidden="true">
        <PhotoLayer name="plantation" className="hero__plantation" speed="0.25" eager />
        <div className="hero__grade" />
        <div className="hero__leaves" data-speed="1.35">
          <PhotoLayer name="leaf" className="hero__leaf hero__leaf--low" sizes="(max-width: 767px) 60vw, 36vw" eager />
          <PhotoLayer name="leaf" className="hero__leaf hero__leaf--high" sizes="(max-width: 767px) 60vw, 36vw" eager />
        </div>
        <div className="hero__fade" />
      </div>

      <div className="container hero__content" data-hero-fade>
        <div className="hero__text" data-hero-intro>
          <span className="hero__eyebrow">
            <Leaf size={15} aria-hidden="true" />
            <span>GIS-based mapping · Guindulman, Bohol</span>
          </span>
          <h1 id="hero-title" className="hero__title">
            <span className="hero__w1">Banana</span> <span className="hero__w2">Plantation</span>{' '}
            <span className="hero__w3">Mapping</span>
          </h1>
          <p className="hero__lead">
            See where banana plantations are in the Municipality of Guindulman — on satellite imagery, within official
            barangay boundaries, and verified before they are published.
          </p>
          <div className="hero__actions">
            <Link to="/map" className="btn btn-gold hero__btn">
              <MapPinned size={18} aria-hidden="true" />
              Explore the Map
            </Link>
            <a href="#statistics" className="btn btn-secondary hero__btn">
              View Statistics
            </a>
          </div>
          <ul className="hero__strengths" aria-label="What the system offers">
            {STRENGTHS.map(({ icon: Icon, text }) => (
              <li key={text}>
                <Icon size={16} aria-hidden="true" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <a href="#plantation" className="hero__cue">
        <span>Scroll to explore</span>
        <ChevronDown size={18} aria-hidden="true" />
      </a>
    </section>
  )
}
