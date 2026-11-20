// Test helpers: load the real boundary + mock files from disk (fetch is unavailable in jsdom).
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(__dirname, '../..')
const read = (p) => JSON.parse(readFileSync(resolve(root, p), 'utf8'))

export const loadBoundaries = () => ({
  municipality: read('public/data/boundaries/guindulman_municipality.geojson'),
  barangays: read('public/data/boundaries/guindulman_barangays.geojson'),
})
export const loadPlantations = () => read('src/data/mock/plantations.geojson')
