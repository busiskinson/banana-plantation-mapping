import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { MapPinned } from 'lucide-react'
import { about } from '../content/about.js'
import DemoDataBadge from '../components/DemoDataBadge.jsx'
import useScrollReveal from '../hooks/useScrollReveal.js'
import './ContentPage.css'

export default function AboutPage() {
  const scope = useRef(null)
  useScrollReveal(scope)
  return (
    <article className="content-page" ref={scope}>
      <header className="content-page__hero">
        <div className="container">
          <span className="eyebrow">Banana Plantation Mapping</span>
          <h1 className="content-page__title">{about.title}</h1>
          <p className="content-page__lead">{about.lead}</p>
        </div>
      </header>

      <div className="container content-body content-body--wide">
        <section className="content-section reveal" aria-labelledby="purpose-h">
          <h2 id="purpose-h">Purpose</h2>
          {about.purpose.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </section>

        <section className="content-section reveal" aria-labelledby="who-h">
          <h2 id="who-h">Who it serves</h2>
          <ul className="card-grid">
            {about.audiences.map((a) => (
              <li key={a.title} className="info-card">
                <h3>{a.title}</h3>
                <p>{a.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="content-section reveal" aria-labelledby="flow-h">
          <h2 id="flow-h">{about.workflowTitle}</h2>
          <p className="content-note">{about.workflowNote}</p>
          <ol className="steps">
            {about.workflow.map((s, i) => (
              <li key={s.title} className="step">
                <span className="step__num" aria-hidden="true">
                  {i + 1}
                </span>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="content-section reveal" aria-labelledby="demo-h">
          <h2 id="demo-h">Demonstration data</h2>
          <DemoDataBadge />
          <p className="content-note">{about.demoNote}</p>
        </section>

        <section className="content-section reveal" aria-labelledby="sources-h">
          <h2 id="sources-h">Data sources</h2>
          <ul className="plain-list">
            {about.sources.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <Link to="/map" className="btn btn-primary">
            <MapPinned size={16} aria-hidden="true" /> Explore the Map
          </Link>
        </section>
      </div>
    </article>
  )
}
