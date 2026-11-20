import { useRef } from 'react'
import { ClipboardList } from 'lucide-react'
import { PLACEHOLDER, research } from '../content/research.js'
import useScrollReveal from '../hooks/useScrollReveal.js'
import './ContentPage.css'

export default function ResearchPage() {
  const scope = useRef(null)
  useScrollReveal(scope)
  return (
    <article className="content-page" ref={scope}>
      <header className="content-page__hero">
        <div className="container">
          <span className="eyebrow">Thesis</span>
          <h1 className="content-page__title">{research.title}</h1>
          <p className="content-page__lead">{research.intro}</p>
        </div>
      </header>

      <div className="container content-page__layout">
        <nav className="content-toc" aria-label="On this page">
          <p className="content-toc__title">On this page</p>
          <ol>
            {research.sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`}>{s.title}</a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="content-body">
          {research.sections.map((s) => (
            <section key={s.id} id={s.id} className="content-section reveal" aria-labelledby={`${s.id}-h`}>
              <h2 id={`${s.id}-h`}>{s.title}</h2>
              {s.body.map((p, i) => (
                <p key={i} className={p === PLACEHOLDER ? 'placeholder' : undefined}>
                  {p}
                </p>
              ))}
              {s.list && (
                <ul className="pill-list">
                  {s.list.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
              {s.id === 'scope' && (
                <div className="empty-state">
                  <ClipboardList size={20} aria-hidden="true" />
                  <div>
                    <h3>{research.accuracy.title}</h3>
                    <p>{research.accuracy.empty}</p>
                  </div>
                </div>
              )}
            </section>
          ))}
        </div>
      </div>
    </article>
  )
}
