import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Globe2, SearchCheck, UploadCloud } from 'lucide-react'
import './HowItWorks.css'

const STEPS = [
  { icon: UploadCloud, title: 'Upload', text: 'Staff upload a file (GeoJSON, CSV, Shapefile, KML/KMZ) or draw fields on the map.' },
  { icon: SearchCheck, title: 'Check', text: 'Every polygon is checked: inside Guindulman, in the right barangay, with a valid date.' },
  { icon: CheckCircle2, title: 'Review', text: 'The Municipal Agriculturist or an administrator approves it, or rejects it with a reason.' },
  { icon: Globe2, title: 'Publish', text: 'Only approved data appears on the public map. Pending and rejected data stay private.' },
]

/** "How it works" steps and the closing call to action. */
export default function HowItWorks() {
  return (
    <section className="section how" aria-labelledby="how-title">
      <div className="container">
        <span className="eyebrow reveal">How it works</span>
        <h2 id="how-title" className="section__title reveal">
          Four steps from field to map
        </h2>
        <ol className="how__steps">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="how-step glass-card reveal">
              <span className="how-step__num" aria-hidden="true">
                {i + 1}
              </span>
              <Icon size={22} className="how-step__icon" aria-hidden="true" />
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>

        <div className="how__cta glass reveal">
          <h2 className="how__cta-title">See Guindulman’s banana plantations</h2>
          <Link to="/map" className="btn btn-primary">
            Explore the Map <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}
