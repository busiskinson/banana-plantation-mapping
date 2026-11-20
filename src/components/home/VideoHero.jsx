import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { BookOpen, MapPinned, Pause, Play } from 'lucide-react'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'
import './VideoHero.css'

/**
 * Full-screen hero built around the pre-rendered Google Flow animation.
 * phase: 'playing' → 'ended' | 'skipped' (title revealed over the final frame)
 *        'blocked' | 'error' | 'reduced' (poster + title shown immediately, Play available)
 * @param {{ src: string, poster: string, finalFrame: string, onEnded?: () => void }} props
 */
export default function VideoHero({ src, poster, finalFrame, onEnded }) {
  const reduced = usePrefersReducedMotion()
  const videoRef = useRef(null)
  const contentRef = useRef(null)
  const [phase, setPhase] = useState(reduced ? 'reduced' : 'playing')
  const [paused, setPaused] = useState(reduced)

  const revealed = phase !== 'playing'
  const failed = phase === 'error'

  // Try to autoplay; browsers may block it (e.g. low-power mode).
  useEffect(() => {
    const v = videoRef.current
    if (!v || reduced) return
    v.muted = true
    Promise.resolve(v.play()).then(
      () => setPaused(false),
      () => {
        setPaused(true)
        setPhase((p) => (p === 'playing' ? 'blocked' : p))
      },
    )
  }, [reduced])

  // Reveal choreography: title, then the actions.
  useLayoutEffect(() => {
    if (!revealed || reduced || !contentRef.current) return undefined
    const ctx = gsap.context(() => {
      gsap.from('.hero__reveal', {
        opacity: 0,
        y: 18,
        duration: 0.6,
        ease: 'power2.out',
        stagger: 0.08,
      })
    }, contentRef)
    return () => ctx.revert()
  }, [revealed, reduced])

  const handleEnded = () => {
    setPhase((p) => (p === 'playing' ? 'ended' : p))
    setPaused(true)
    onEnded?.()
  }

  const togglePlayback = () => {
    const v = videoRef.current
    if (!v) return
    if (v.paused || paused) {
      if (v.ended) v.currentTime = 0
      Promise.resolve(v.play()).then(() => setPaused(false), () => setPaused(true))
    } else {
      v.pause()
      setPaused(true)
    }
  }

  return (
    <section
      className={`hero hero--${phase}`}
      data-testid="video-hero"
      data-revealed={revealed ? 'true' : 'false'}
      aria-labelledby="hero-title"
    >
      <div className="hero__media" aria-hidden="true">
        {failed ? (
          <img src={poster} alt="" className="hero__video" />
        ) : (
          <video
            ref={videoRef}
            className="hero__video"
            src={src}
            poster={phase === 'ended' ? finalFrame : poster}
            muted
            playsInline
            preload="auto"
            onEnded={handleEnded}
            onError={() => setPhase('error')}
          />
        )}
        <div className="hero__scrim" />
        {revealed && !reduced && <div className="hero__scan" />}
      </div>

      <div className="hero__content container" ref={contentRef}>
        <div className={`hero__text ${revealed ? 'is-revealed' : ''}`}>
          <span className="eyebrow hero__reveal">Guindulman · Bohol · Philippines</span>
          <h1 id="hero-title" className="hero__title hero__reveal">
            Banana Plantation Mapping
          </h1>
          <p className="hero__subtitle hero__reveal">
            GIS-based mapping and visualization for the Municipality of Guindulman, Bohol
          </p>
          {revealed && (
            <div className="hero__actions hero__reveal">
              <Link to="/map" className="btn btn-primary">
                <MapPinned size={16} aria-hidden="true" />
                Explore the Map
              </Link>
              <Link to="/research" className="btn btn-ghost">
                <BookOpen size={16} aria-hidden="true" />
                Read the Research
              </Link>
            </div>
          )}
        </div>
      </div>

      <div className="hero__controls">
        {!revealed && (
          <button type="button" className="hero__control" onClick={() => setPhase('skipped')}>
            Skip intro
          </button>
        )}
        {!failed && (
          <button
            type="button"
            className="hero__control hero__control--icon"
            onClick={togglePlayback}
            aria-label={paused ? 'Play background video' : 'Pause background video'}
          >
            {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
          </button>
        )}
      </div>

      <p className="hero__caption">Cinematic illustration — official boundaries on the map</p>
    </section>
  )
}
