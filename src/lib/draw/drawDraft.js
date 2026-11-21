// Fields drawn on the portal map ("Draw on map"), and turning them into a GeoJSON file that goes
// down the same path as an uploaded file (parse → validate → store original → submit).
import { pointOnFeature } from '@turf/turf'
import { barangayAt } from '../gis/analysis.js'

const pad = (n) => String(n).padStart(2, '0')

/** Today's LOCAL date as YYYY-MM-DD (toISOString would use UTC and can be a day off in PH time). */
export const todayISO = (now = new Date()) => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`

/** A polygon with a real outer ring (≥ 3 corners + closing point). Editing can empty a ring. */
const isUsable = (geometry) => (geometry?.coordinates?.[0]?.length ?? 0) >= 4

/** Name of the barangay containing the drawn shape (tested on a point inside it), or null. */
export function suggestBarangay(geometry, barangays) {
  if (!isUsable(geometry)) return null
  const inside = pointOnFeature({ type: 'Feature', properties: {}, geometry }).geometry.coordinates
  return barangayAt(inside, barangays)?.properties.name ?? null
}

/**
 * @typedef {{ id: string, geometry: object, barangay: string, barangayTouched: boolean,
 *   date_collected: string, plantation_code: string, variety: string, remarks: string }} DrawnField
 * @param {{ fields: DrawnField[] }} state
 */
export function draftReducer(state, action) {
  const map = (fn) => ({ ...state, fields: state.fields.map((f) => (f.id === action.id ? fn(f) : f)) })
  switch (action.type) {
    case 'add':
      return {
        ...state,
        fields: [
          ...state.fields,
          {
            id: action.id,
            geometry: action.geometry,
            barangay: suggestBarangay(action.geometry, action.barangays) ?? '',
            barangayTouched: false,
            date_collected: action.today,
            plantation_code: '',
            variety: '',
            remarks: '',
          },
        ],
      }
    case 'reshape':
      // An emptied shape (e.g. a corner removed below 3) is ignored: keep the last good one.
      if (!isUsable(action.geometry)) return state
      // Keep suggesting the barangay until the user has chosen one themselves.
      return map((f) => ({
        ...f,
        geometry: action.geometry,
        barangay: f.barangayTouched ? f.barangay : (suggestBarangay(action.geometry, action.barangays) ?? ''),
      }))
    case 'update':
      return map((f) => ({ ...f, ...action.patch, ...('barangay' in action.patch ? { barangayTouched: true } : {}) }))
    case 'remove':
      return { ...state, fields: state.fields.filter((f) => f.id !== action.id) }
    case 'clear':
      return { ...state, fields: [] }
    default:
      return state
  }
}

/** Properties in a fixed order; blank optional details are left out (not saved as ""). */
function properties(f) {
  const p = {}
  const code = f.plantation_code.trim()
  if (code) p.plantation_code = code
  p.barangay = f.barangay
  p.date_collected = f.date_collected
  if (f.variety) p.variety = f.variety
  const remarks = f.remarks.trim()
  if (remarks) p.remarks = remarks
  return p
}

export const fieldsToFeatureCollection = (fields) => ({
  type: 'FeatureCollection',
  features: fields.map((f) => ({ type: 'Feature', properties: properties(f), geometry: f.geometry })),
})

/** The drawn fields as a .geojson File (stored as the dataset's original file). */
export const drawnFile = (fields, date) =>
  new File([JSON.stringify(fieldsToFeatureCollection(fields), null, 2)], `drawn-fields-${date}.geojson`, {
    type: 'application/geo+json',
  })
