import { ClipboardList, Layers, Map, Satellite } from 'lucide-react'
import './FeatureCards.css'

// Each card describes what the system actually does today (see content/about.js).
const FEATURES = [
  {
    icon: Satellite,
    title: 'Sentinel-2 Satellite Imagery',
    text: 'A cloud-free 2024 mosaic of Copernicus Sentinel-2 imagery (EOxCloudless) shows the land cover around every mapped plantation.',
  },
  {
    icon: Layers,
    title: 'Banana Plantation Classification',
    text: 'Each plantation area is recorded with its barangay and banana variety, and is coloured by variety on the map and in the statistics.',
  },
  {
    icon: Map,
    title: 'Interactive GIS Mapping',
    text: 'Official boundaries of all 19 barangays, layer switches, search, and tools to measure areas, perimeters and distances.',
  },
  {
    icon: ClipboardList,
    title: 'Agricultural Planning and Monitoring',
    text: 'Staff upload and review plantation data; only approved data is published, with summaries by barangay downloadable as CSV.',
  },
]

/** Four glass feature cards, staggered in as they scroll into view. */
export default function FeatureCards() {
  return (
    <section className="section features" data-scene="features" aria-labelledby="features-title">
      <div className="features__aurora" data-speed="0.5" aria-hidden="true" />
      <div className="container">
        <span className="eyebrow reveal">What the system does</span>
        <h2 id="features-title" className="section__title reveal">
          From field data to a verified map
        </h2>
        <ul className="features__grid" data-stagger>
          {FEATURES.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="feature-card glass-card reveal">
              <span className="feature-card__num mono" aria-hidden="true">
                0{i + 1}
              </span>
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
