import { asset } from '../../../lib/asset.js'

/*
 * Photographic parallax layers for the cinematic homepage. Photos: Unsplash (Unsplash License), resized
 * and lightly graded into public/media/cinema/ as WebP in a large and a small size. They are scenic and
 * illustrative — not photographs of Guindulman — so every scene that uses one says so in its caption.
 */

export const PHOTOS = {
  plantation: { sizes: [1600, 960], credit: 'Banana plantation, Mae Yao, Thailand (Rowan Heuvel, Unsplash)' },
  aerial: { sizes: [1600, 960], credit: 'Aerial banana plantation, Guía de Isora, Tenerife (Geio Tischler, Unsplash)' },
  bunch: { sizes: [1400, 720], credit: 'Banana bunch on the plant (Unsplash)' },
  leaves: { sizes: [1400, 720], credit: 'Banana leaves, Thiruvananthapuram, India (Unsplash)' },
  leaf: { sizes: [1000], credit: 'Banana leaf (Pierre Châtel-Innocenti, Unsplash)' },
  mist: { sizes: [1000], credit: 'Fog over forested mountains (Unsplash), made into a mist layer' },
}

/** srcset for one of the photos above. */
export const photoSrcSet = (name) =>
  PHOTOS[name].sizes.map((w) => `${asset(`media/cinema/${name}-${w}.webp`)} ${w}w`).join(', ')

export const photoSrc = (name) => asset(`media/cinema/${name}-${PHOTOS[name].sizes.at(-1)}.webp`)
