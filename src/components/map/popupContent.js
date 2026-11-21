import { formatCoord } from '../../lib/gis/analysis.js'

const line = (tag, text, className) => {
  const el = document.createElement(tag)
  el.textContent = text
  if (className) el.className = className
  return el
}

/**
 * Click popup: title, optional subtitle, the clicked point's coordinates and which barangay it is in.
 * @param {{ title: string, subtitle?: string, lat: number, lng: number, barangayName: string | null }} p
 */
export function popupContent({ title, subtitle, lat, lng, barangayName }) {
  const el = document.createElement('div')
  el.className = 'map-popup'
  el.append(line('strong', title))
  if (subtitle) el.append(line('span', subtitle))
  el.append(line('span', formatCoord(lat, lng), 'map-popup__coord'))
  el.append(line('span', barangayName ? `In ${barangayName}` : 'Outside Guindulman', 'map-popup__where'))
  return el
}
