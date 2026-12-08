import PhotoLayer from './scenery/PhotoLayer.jsx'
import { PHOTOS } from './scenery/photos.js'
import './AerialSection.css'

/**
 * From the ground into the air: a full-bleed aerial photo of a banana plantation that zooms out and drifts
 * as the visitor scrolls, between the close-up and the satellite view. Illustrative photo, not Guindulman.
 */
export default function AerialSection() {
  return (
    <section className="aerial" data-scene="aerial" aria-labelledby="aerial-title">
      <div className="aerial__scene" aria-hidden="true">
        <div className="aerial__drift" data-speed="0.55">
          <PhotoLayer name="aerial" className="aerial__photo" zoom="1.25" />
        </div>
        <PhotoLayer name="mist" className="aerial__mist" speed="0.9" sizes="140vw" />
        <div className="aerial__grade" />
      </div>

      <div className="container aerial__content">
        <span className="eyebrow reveal">Rising above the fields</span>
        <h2 id="aerial-title" className="section__title reveal">
          Row after row, block after block
        </h2>
        <p className="section__lead reveal">
          From the air, a plantation becomes shapes: blocks of canopy separated by paths and boundaries. Mapping
          turns those shapes into polygons that can be measured, checked and shared.
        </p>
      </div>

      <p className="aerial__credit">Illustrative photo: {PHOTOS.aerial.credit}. Not Guindulman.</p>
    </section>
  )
}
