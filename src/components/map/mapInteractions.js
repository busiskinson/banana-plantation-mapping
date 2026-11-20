/**
 * Decide what a map click selects. Plantations sit inside barangays, so a plantation hit wins.
 * @param {Array<{properties: object}>} plantationHits features from the plantation-fill layer
 * @param {Array<{properties: object}>} barangayHits features from the barangay-fill layer
 * @returns {{ type: 'plantation' | 'barangay', id: string } | null}
 */
export function resolveClick(plantationHits, barangayHits) {
  if (plantationHits?.length) return { type: 'plantation', id: plantationHits[0].properties.id }
  if (barangayHits?.length) return { type: 'barangay', id: barangayHits[0].properties.psgc_code }
  return null
}
