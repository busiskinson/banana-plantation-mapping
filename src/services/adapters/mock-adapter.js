// Demonstration data adapter. The ONLY module allowed to import src/data/mock/*.
import plantations from '../../data/mock/plantations.geojson?raw'
import stats from '../../data/mock/dashboard-statistics.json'
import { asset } from '../../lib/asset.js'

const plantationFC = JSON.parse(plantations)

async function fetchJson(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Could not load ${url} (${res.status})`)
  return res.json()
}

export const mockAdapter = {
  async getBoundaries() {
    const [municipality, barangays] = await Promise.all([
      fetchJson(asset('data/boundaries/guindulman_municipality.geojson')),
      fetchJson(asset('data/boundaries/guindulman_barangays.geojson')),
    ])
    return { municipality, barangays }
  },
  async getPublicPlantations() {
    return structuredClone(plantationFC)
  },
  async getSummaryStats() {
    return structuredClone(stats)
  },
}
