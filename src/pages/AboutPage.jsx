import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { area } from '@turf/turf'
import { BookOpen, Cpu, Database, Map as MapIcon, MapPinned, Satellite, Target, Users, Workflow, ClipboardCheck } from 'lucide-react'
import { about } from '../content/about.js'
import { getBoundaries } from '../services/map-service.js'
import DemoDataBadge from '../components/DemoDataBadge.jsx'
import useCinematicScroll from '../hooks/useCinematicScroll.js'
import PageHero from '../components/layout/PageHero.jsx'
import { PHOTOS } from '../components/home/scenery/photos.js'
import './ContentPage.css'

/** One About section: a glass card with an h2 that names the region. */
function Section({ id, title, icon: Icon, wide = false, children }) {
  return (
    <section className={`content-section glass-card reveal ${wide ? 'content-section--wide' : ''}`} aria-labelledby={id}>
      <h2 id={id}>
        <span className="content-section__icon">
          <Icon size={18} aria-hidden="true" />
        </span>
        {title}
      </h2>
      {children}
    </section>
  )
}

/** Barangay count and municipal area, computed live from the boundary data. */
function useStudyAreaFacts() {
  const [facts, setFacts] = useState({ status: 'loading' })
  useEffect(() => {
    let alive = true
    getBoundaries()
      .then((b) => {
        if (!alive) return
        setFacts({ status: 'ready', barangays: b.barangays.features.length, km2: area(b.municipality.features[0]) / 1e6 })
      })
      .catch(() => alive && setFacts({ status: 'error' }))
    return () => {
      alive = false
    }
  }, [])
  return facts
}

export default function AboutPage() {
  const scope = useRef(null)
  useCinematicScroll(scope)
  const facts = useStudyAreaFacts()

  return (
    <article className="content-page" ref={scope}>
      <PageHero
        photo="leaves"
        eyebrow="Banana Plantation Mapping"
        title={about.title}
        lead={about.lead}
        credit={`Illustrative photo: ${PHOTOS.leaves.credit}. Not Guindulman.`}
        cue={{ href: '#overview-h', label: 'Read more' }}
      />

      <div className="container about-grid">
        <Section id="overview-h" icon={BookOpen} title="Overview">
          {about.overview.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </Section>

        <Section id="study-h" icon={MapIcon} title="Study area">
          <p>{about.studyArea.text}</p>
          {facts.status === 'loading' && <span className="skeleton about-facts__skeleton" aria-hidden="true" />}
          {facts.status === 'ready' && (
            <p className="about-facts">
              <span className="mono">
                {facts.barangays} barangays · {facts.km2.toFixed(1)} km²
              </span>
              <span className="about-facts__label">{about.studyArea.label}</span>
            </p>
          )}
        </Section>

        <Section id="purpose-h" icon={Target} title="Purpose">
          {about.purpose.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </Section>

        <Section id="who-h" icon={Users} title="Who it serves">
          <ul className="about-list">
            {about.audiences.map((a) => (
              <li key={a.title}>
                <h3>{a.title}</h3>
                <p>{a.text}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="method-h" icon={Workflow} title="How the system works" wide>
          <ol className="steps">
            {about.method.map((s, i) => (
              <li key={s.title} className="step">
                <span className="step__num" aria-hidden="true">
                  {i + 1}
                </span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="tech-h" icon={Cpu} title="Technology">
          <ul className="tech-list">
            {about.technology.map((t) => (
              <li key={t.name}>
                <span className="chip chip--live">{t.name}</span>
                <span>{t.role}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="imagery-h" icon={Satellite} title="Satellite imagery">
          <p>{about.imagery.text}</p>
          <p className="about-muted">{about.imagery.licence}</p>
        </Section>

        <Section id="results-h" icon={ClipboardCheck} title="Results and accuracy">
          <p className="about-muted">{about.results.text}</p>
        </Section>

        <Section id="sources-h" icon={Database} title="Data sources and acknowledgements" wide>
          <ul className="plain-list">
            {about.sources.map((s) => (
              <li key={s}>{s}</li>
            ))}
            {about.acknowledgements.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <div className="about-demo">
            <DemoDataBadge />
            <p>{about.demoNote}</p>
          </div>
          <Link to="/map" className="btn btn-primary">
            <MapPinned size={16} aria-hidden="true" /> Explore the Map
          </Link>
        </Section>
      </div>
    </article>
  )
}
