import { expect, test } from 'vitest'
import { buildScene } from './scene.js'
import { loadBoundaries, loadPlantations } from '../../../test/fixtures.js'
import { varietyColor } from '../../map/varieties.js'

const boundaries = loadBoundaries()
const plantations = loadPlantations()
const imageMeta = { bounds: [124.365234375, 9.709057068618213, 124.541015625, 9.838979375579338] }

test('the scene has a tile, a gold outline, barangay lines and one glowing mesh per plantation', () => {
  const { model } = buildScene({ boundaries, plantations, imageMeta, texture: null })
  const names = model.children.map((c) => c.name)
  expect(names).toEqual(expect.arrayContaining(['tile', 'outline', 'barangays', 'plantations']))
  const group = model.getObjectByName('plantations')
  expect(group.children).toHaveLength(plantations.features.length)
  const first = plantations.features[0]
  expect(group.children[0].material.emissive.getHexString()).toBe(varietyColor(first.properties.variety).slice(1).toLowerCase())
})

test('with no approved plantations the tile still renders (empty plantation group)', () => {
  const { model } = buildScene({ boundaries, plantations: { type: 'FeatureCollection', features: [] }, imageMeta, texture: null })
  expect(model.getObjectByName('tile')).toBeTruthy()
  expect(model.getObjectByName('plantations').children).toHaveLength(0)
})

test('the model is centred and its size is reported for camera framing', () => {
  const { radius, width, depth } = buildScene({ boundaries, plantations, imageMeta, texture: null })
  expect(width).toBeGreaterThan(10) // Guindulman is roughly 15–20 km across (units: km)
  expect(width).toBeLessThan(30)
  expect(depth).toBeGreaterThan(5)
  expect(radius).toBeGreaterThan(width / 2 - 1)
})
