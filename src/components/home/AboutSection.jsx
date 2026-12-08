import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, ClipboardCheck, FileUp, Map, MapPinned, ShieldCheck, Table2 } from 'lucide-react'
import { about } from '../../content/about.js'
import PhotoLayer from './scenery/PhotoLayer.jsx'
import './AboutSection.css'

// Objectives and benefits restate what the system does (content/about.js); no outcomes are claimed.
const OBJECTIVES = [
  'Bring plantation areas, official barangay boundaries and satellite imagery together on one interactive map.',
  'Make plantation information easier to review, discuss and share between the office, partner organisations and the public.',
  'Publish only data that the Municipal Agriculturist or an administrator has approved.',
  'Focus on mapping and visualization: the system does not predict disease, yield or harvest.',
]

const BENEFITS = [
  { icon: Map, title: 'One shared map', text: 'Every approved plantation area by barangay and variety, in one place.' },
  { icon: FileUp, title: 'Upload what you have', text: 'GeoJSON, CSV, zipped Shapefile, KML or KMZ — or draw fields on the satellite map.' },
  { icon: ShieldCheck, title: 'Problems caught early', text: 'Each polygon is checked: inside Guindulman, in a real barangay, with a valid date.' },
  { icon: ClipboardCheck, title: 'A clear review step', text: 'Approve a dataset, or reject it with a reason so it can be fixed and resubmitted.' },
  { icon: Table2, title: 'Reports for planning', text: 'Plantation area by barangay and by dataset status, downloadable as CSV.' },
]

/**
 * Purpose, objectives and benefits for MAO personnel over the plantation photo (back where the journey began),
 * with real leaves framing it, then the closing call.
 */
export default function AboutSection() {
  return (
    <section className="about-cine" data-scene="about" aria-labelledby="about-cine-title">
      <div className="about-cine__scene" aria-hidden="true">
        <PhotoLayer name="plantation" className="about-cine__photo" speed="0.55" />
        <PhotoLayer name="mist" className="about-cine__mist" speed="0.75" sizes="140vw" />
        <div className="about-cine__grade" />
        <div className="about-cine__leaves" data-speed="1.2">
          <PhotoLayer name="leaf" className="about-cine__leaf about-cine__leaf--left" sizes="36vw" />
          <PhotoLayer name="leaf" className="about-cine__leaf about-cine__leaf--right" sizes="36vw" />
        </div>
      </div>

      <div className="container">
        <div className="about-cine__intro">
          <span className="eyebrow reveal">About the project</span>
          <h2 id="about-cine-title" className="section__title reveal">
            Built for the Municipal Agriculture Office of Guindulman
          </h2>
          <p className="section__lead reveal">{about.lead}</p>
        </div>

        <div className="about-cine__grid">
          <div className="about-cine__panel glass reveal">
            <h3>Objectives</h3>
            <ul className="about-cine__objectives">
              {OBJECTIVES.map((o) => (
                <li key={o}>
                  <CheckCircle2 size={18} aria-hidden="true" />
                  <span>{o}</span>
                </li>
              ))}
            </ul>
            <p className="fine-print">{about.results.text}</p>
          </div>

          <div className="about-cine__panel glass reveal">
            <h3>For agriculturists and MAO personnel</h3>
            <ul className="about-cine__benefits" data-stagger>
              {BENEFITS.map(({ icon: Icon, title, text }) => (
                <li key={title} className="reveal">
                  <span className="about-cine__icon" aria-hidden="true">
                    <Icon size={18} />
                  </span>
                  <span>
                    <strong>{title}</strong>
                    <span>{text}</span>
                  </span>
                </li>
              ))}
            </ul>
            <Link to="/about" className="btn btn-ghost">
              More about the system <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="about-cine__final glass--strong glass reveal">
          <div>
            <h2 className="about-cine__final-title">See Guindulman’s banana plantations</h2>
            <p>Approved plantation areas on Sentinel-2 imagery, within official barangay boundaries.</p>
          </div>
          <div className="about-cine__final-actions">
            <Link to="/map" className="btn btn-gold">
              <MapPinned size={18} aria-hidden="true" /> Explore the Map
            </Link>
            <Link to="/login" className="btn btn-secondary">
              Staff sign-in
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
