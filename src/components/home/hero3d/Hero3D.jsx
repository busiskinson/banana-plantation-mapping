import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { buildScene, TILE_DEPTH } from './scene.js'
import imageMeta from '../../../../public/media/guindulman-satellite.json'

const SPIN_SPEED = 0.06 // rad/s (~3.4°/s)
const TILT_MAX = THREE.MathUtils.degToRad(6)
const FOV = 30
const ELEVATION = THREE.MathUtils.degToRad(52)

/** A soft dark shadow under the tile (radial gradient). Skipped where 2D canvas is unavailable. */
function shadowPlane(radius) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')
  if (!ctx) return null
  const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 128)
  g.addColorStop(0, 'rgba(0,0,0,0.55)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  const tex = new THREE.CanvasTexture(c)
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.6, radius * 2.6), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }))
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = -0.05
  return mesh
}

/**
 * Frame the model for the viewport, then shift the picture (not the model): to the right on wide
 * screens so it sits beside the text, and down on phones so it sits below the buttons.
 */
function frame(camera, radius, width, height) {
  const aspect = width / height
  camera.aspect = aspect
  const wide = aspect >= 1.25
  const narrow = aspect < 0.85
  const r = radius * (wide ? 1.12 : 1.02)
  const vHalf = THREE.MathUtils.degToRad(FOV / 2)
  const hHalf = Math.atan(Math.tan(vHalf) * aspect)
  const dist = Math.max(r / Math.tan(vHalf), r / Math.tan(hHalf)) * 1.02
  const target = new THREE.Vector3(0, TILE_DEPTH, 0)
  camera.position.set(0, target.y + Math.sin(ELEVATION) * dist, Math.cos(ELEVATION) * dist)
  camera.lookAt(target)
  if (wide) camera.setViewOffset(width, height, -width * 0.2, 0, width, height)
  else if (narrow) camera.setViewOffset(width, height, 0, -height * 0.2, width, height)
  else camera.clearViewOffset()
  camera.updateProjectionMatrix()
}

/**
 * Full-bleed 3D Guindulman (official boundaries + baked EOxCloudless image + approved plantations).
 * @param {{ boundaries: object | null, plantations: object | null, paused: boolean, reducedMotion: boolean,
 *           onUnsupported?: () => void }} props
 */
export default function Hero3D({ boundaries, plantations, paused, reducedMotion, onUnsupported }) {
  const ref = useRef(null)
  // Latest props for the animation loop / error path without re-creating the scene.
  const motion = useRef({ paused, reducedMotion })
  const unsupported = useRef(onUnsupported)
  useEffect(() => {
    motion.current = { paused, reducedMotion }
    unsupported.current = onUnsupported
  })

  useEffect(() => {
    const container = ref.current
    if (!container || !boundaries) return undefined
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    } catch {
      unsupported.current?.()
      return undefined
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    const canvas = renderer.domElement
    canvas.style.touchAction = 'pan-y' // vertical swipes scroll the page; horizontal drags rotate
    container.appendChild(canvas)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 500)
    scene.add(new THREE.HemisphereLight(0xffffff, 0x1a2a20, 1.4))
    const sun = new THREE.DirectionalLight(0xffffff, 1.8)
    sun.position.set(6, 12, 8)
    scene.add(sun)

    const texture = new THREE.TextureLoader().load('/media/guindulman-satellite.jpg')
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
    const { model, radius } = buildScene({
      boundaries,
      plantations: plantations ?? { type: 'FeatureCollection', features: [] },
      imageMeta,
      texture,
    })
    const tilt = new THREE.Group()
    const spin = new THREE.Group()
    spin.add(model)
    const shadow = shadowPlane(radius)
    if (shadow) spin.add(shadow)
    tilt.add(spin)
    scene.add(tilt)

    const resize = () => {
      const w = container.clientWidth || 1
      const h = container.clientHeight || 1
      renderer.setSize(w, h)
      frame(camera, radius, w, h)
    }
    resize()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null
    ro?.observe(container)

    // Pointer: gentle tilt toward the pointer; horizontal drag rotates.
    const pointer = { x: 0, y: 0 }
    let drag = null
    const onMove = (e) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1
      if (drag !== null) {
        spin.rotation.y += (e.clientX - drag) * 0.006
        drag = e.clientX
      }
    }
    const onDown = (e) => (drag = e.clientX)
    const onUp = () => (drag = null)
    window.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)

    // Only animate while the hero is on screen and the tab is visible.
    let onScreen = true
    const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(([en]) => (onScreen = en.isIntersecting)) : null
    io?.observe(container)

    const clock = new THREE.Clock()
    let raf = 0
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min(clock.getDelta(), 0.1)
      if (!onScreen || document.hidden) return
      const { paused: p, reducedMotion: rm } = motion.current
      if (!p && !rm && drag === null) spin.rotation.y += SPIN_SPEED * dt
      const tx = rm ? 0 : pointer.y * TILT_MAX
      const tz = rm ? 0 : -pointer.x * TILT_MAX
      tilt.rotation.x += (tx - tilt.rotation.x) * Math.min(1, dt * 3)
      tilt.rotation.z += (tz - tilt.rotation.z) * Math.min(1, dt * 3)
      renderer.render(scene, camera)
    }
    tick()

    return () => {
      cancelAnimationFrame(raf)
      ro?.disconnect()
      io?.disconnect()
      window.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      scene.traverse((o) => {
        o.geometry?.dispose()
        for (const m of [].concat(o.material ?? [])) {
          m.map?.dispose()
          m.dispose()
        }
      })
      texture.dispose()
      renderer.dispose()
      renderer.forceContextLoss?.()
      canvas.remove()
    }
  }, [boundaries, plantations])

  return <div ref={ref} className="hero3d" aria-hidden="true" />
}
