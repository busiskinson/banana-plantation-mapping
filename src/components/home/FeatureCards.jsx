import { BarChart3, ClipboardCheck, Map, Ruler } from 'lucide-react'
import './FeatureCards.css'

const FEATURES = [
  {
    icon: Map,
    title: 'Interactive map',
    text: 'View plantation areas on satellite imagery together with the official boundaries of all 19 barangays.',
  },
  {
    icon: Ruler,
    title: 'GIS tools',
    text: 'Measure areas, perimeters and distances, read coordinates, and see which barangay any point is in.',
  },
  {
    icon: ClipboardCheck,
    title: 'Review workflow',
    text: 'Only data approved by the Municipal Agriculturist or an administrator is published on the public map.',
  },
  {
    icon: BarChart3,
    title: 'Reports',
    text: 'Summaries of plantation area by barangay and by dataset status, downloadable as CSV.',
  },
]

/** "What the system does": four feature cards. */
export default function FeatureCards() {
  return (
    <section className="section features" aria-labelledby="features-title">
      <div className="container">
        <span className="eyebrow reveal">What the system does</span>
        <h2 id="features-title" className="section__title reveal">
          From field data to a verified map
        </h2>
        <ul className="features__grid">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="feature-card glass-card reveal">
              <span className="feature-card__icon" aria-hidden="true">
                <Icon size={22} />
              </span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
