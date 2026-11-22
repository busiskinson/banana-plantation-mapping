// Builds the 3D Guindulman model (Three.js objects only; no renderer, so it is unit-testable).
// Units: kilometres. The tile lies flat (XZ plane) with its top face at y = TILE_DEPTH.
import * as THREE from 'three'
import { bbox } from '@turf/turf'
import { makeProjector, makeUnprojector, mercatorUV, outerRings } from './geometry.js'
import { varietyColor } from '../../map/varieties.js'

export const TILE_DEPTH = 0.45 // ≈ 3% of the municipality's width
const LIFT = 0.012 // lines and plantations sit just above the top face
const GOLD = 0xc9a227
const LINE = 0xf2f1ec

/**
 * @param {{ boundaries: { municipality: object, barangays: object }, plantations: object,
 *           imageMeta: { bounds: number[] }, texture: THREE.Texture | null }} input
 * @returns {{ model: THREE.Group, radius: number, width: number, depth: number }}
 */
export function buildScene({ boundaries, plantations, imageMeta, texture }) {
  const muni = boundaries.municipality.features[0]
  const box = bbox(boundaries.municipality)
  const toM = makeProjector(box)
  const toLngLat = makeUnprojector(box)
  const km = (lng, lat) => toM(lng, lat).map((v) => v / 1000)
  const model = new THREE.Group()
  model.name = 'guindulman'

  // ── Tile: municipal outline extruded upward; satellite on top, dark walls ──
  const uvGen = {
    generateTopUV(geometry, vertices, a, b, c) {
      return [a, b, c].map((i) => {
        const [lng, lat] = toLngLat(vertices[i * 3] * 1000, vertices[i * 3 + 1] * 1000)
        const [u, v] = mercatorUV(lng, lat, imageMeta.bounds)
        return new THREE.Vector2(u, v)
      })
    },
    generateSideWallUV() {
      return [new THREE.Vector2(0, 0), new THREE.Vector2(1, 0), new THREE.Vector2(1, 1), new THREE.Vector2(0, 1)]
    },
  }
  const shapes = outerRings(muni).map((ring) => new THREE.Shape(ring.map(([lng, lat]) => new THREE.Vector2(...km(lng, lat)))))
  const tileGeom = new THREE.ExtrudeGeometry(shapes, { depth: TILE_DEPTH, bevelEnabled: false, UVGenerator: uvGen })
  const top = texture
    ? new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9, metalness: 0 })
    : new THREE.MeshStandardMaterial({ color: 0x2c4a2e, roughness: 0.9 })
  const sides = new THREE.MeshStandardMaterial({ color: 0x141b17, roughness: 1 })
  const tile = new THREE.Mesh(tileGeom, [top, sides])
  tile.name = 'tile'
  // Extrusion runs along +Z; rotate so the tile lies flat with its top facing up (+Y).
  tile.rotation.x = -Math.PI / 2
  model.add(tile)

  const at = (lng, lat, y) => {
    const [x, z] = km(lng, lat)
    return new THREE.Vector3(x, y, -z)
  }

  // ── Gold municipal outline ──
  const outline = new THREE.Group()
  outline.name = 'outline'
  for (const ring of outerRings(muni)) {
    const pts = ring.map(([lng, lat]) => at(lng, lat, TILE_DEPTH + LIFT))
    outline.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: GOLD })))
  }
  model.add(outline)

  // ── Barangay lines ──
  const segs = []
  for (const f of boundaries.barangays.features) {
    for (const ring of outerRings(f)) {
      for (let i = 0; i < ring.length - 1; i++) segs.push(at(...ring[i], TILE_DEPTH + LIFT * 0.8), at(...ring[i + 1], TILE_DEPTH + LIFT * 0.8))
    }
  }
  const barangays = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(segs),
    new THREE.LineBasicMaterial({ color: LINE, transparent: true, opacity: 0.35 }),
  )
  barangays.name = 'barangays'
  model.add(barangays)

  // ── Plantations: flat glowing shapes in their variety colour ──
  const plants = new THREE.Group()
  plants.name = 'plantations'
  for (const f of plantations.features) {
    const color = new THREE.Color(varietyColor(f.properties.variety))
    const geom = new THREE.ShapeGeometry(outerRings(f).map((ring) => new THREE.Shape(ring.map(([lng, lat]) => new THREE.Vector2(...km(lng, lat))))))
    const mesh = new THREE.Mesh(
      geom,
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
    )
    mesh.rotation.x = -Math.PI / 2
    mesh.position.y = TILE_DEPTH + LIFT * 1.5
    mesh.userData.id = f.properties.id
    plants.add(mesh)
  }
  model.add(plants)

  // Size for camera framing (the projector is centred on the bbox, so the model is centred).
  const [x0, y0] = km(box[0], box[1])
  const [x1, y1] = km(box[2], box[3])
  const width = x1 - x0
  const depth = y1 - y0
  return { model, width, depth, radius: Math.hypot(width, depth) / 2 }
}
