import { Link } from 'react-router-dom'
import { ArrowRight, Layers, ShieldCheck, UploadCloud } from 'lucide-react'

const POINTS = [
  {
    icon: Layers,
    title: 'Visualize',
    text: 'View plantation areas on satellite imagery together with official barangay boundaries.',
  },
  {
    icon: ShieldCheck,
    title: 'Verify',
    text: 'Only data approved by the Municipal Agriculturist or an administrator is published on the public map.',
  },
  {
    icon: UploadCloud,
    title: 'Update',
    text: 'Verified Municipal Agriculture Office data can replace the demonstration data without rebuilding the system.',
  },
]

export default function AboutTeaser() {
  return (
    <section className="section about-teaser" aria-labelledby="about-teaser-title">
      <div className="container">
        <div className="reveal">
          <span className="eyebrow">About the system</span>
          <h2 id="about-teaser-title" className="section__title">
            Spatial information for agricultural planning
          </h2>
        </div>
        <ul className="point-grid">
          {POINTS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="point-card reveal">
              <Icon size={22} aria-hidden="true" className="point-card__icon" />
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
        <Link to="/about" className="btn btn-ghost reveal">
          How the system works <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}
