import { useLayoutEffect } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import usePrefersReducedMotion from './usePrefersReducedMotion.js'

gsap.registerPlugin(ScrollTrigger)

/**
 * The homepage's cinematic scrolling, all inside `scopeRef`:
 * - Lenis smooth scrolling (desktop pointers only), driven by GSAP's ticker so ScrollTrigger stays in sync.
 * - Parallax: every `[data-speed]` element moves relative to its `[data-scene]` section.
 *   speed 1 = moves with the page, 0 = stays put, above 1 = foreground (moves faster than the page).
 * - `[data-zoom="1.25"]`: scales from that value down to 1 while its scene scrolls through.
 * - `.reveal`: fades and slides in once; children of `[data-stagger]` come in one after another.
 * - `[data-hero-intro]` children: the hero's opening sequence on load.
 * Only transforms and opacity are animated (no layout, no filters). Under prefers-reduced-motion
 * nothing moves and nothing is hidden.
 */
export default function useCinematicScroll(scopeRef) {
  const reduced = usePrefersReducedMotion()

  useLayoutEffect(() => {
    const root = scopeRef.current
    if (reduced || !root) return undefined

    // Smooth scrolling only for mouse/trackpad: touch screens keep their native momentum scrolling.
    const fine = window.matchMedia?.('(pointer: fine)').matches
    let lenis = null
    let tick = null
    if (fine) {
      lenis = new Lenis({ duration: 1.1, anchors: { offset: -80 }, autoRaf: false })
      lenis.on('scroll', ScrollTrigger.update)
      tick = (time) => lenis.raf(time * 1000)
      gsap.ticker.add(tick)
      gsap.ticker.lagSmoothing(0)
    }

    const mm = gsap.matchMedia()
    const ctx = gsap.context(() => {
      mm.add({ phone: '(max-width: 767px)', wide: '(min-width: 768px)' }, ({ conditions }) => {
        // Phones: half the travel, so layers never drift far from their scene.
        const amp = conditions.phone ? 0.5 : 1

        gsap.utils.toArray('[data-speed]', root).forEach((el) => {
          const scene = el.closest('[data-scene]')
          if (!scene) return
          const speed = Number(el.dataset.speed)
          const pinnedTop = scene.dataset.scene === 'hero'
          // Hero: starts at rest (the page opens on it). Other scenes: centred, so layers line up mid-way.
          const travel = () => (1 - speed) * amp * (pinnedTop ? scene.offsetHeight : (scene.offsetHeight + window.innerHeight) * 0.35)
          gsap.fromTo(
            el,
            { y: () => (pinnedTop ? 0 : -travel() / 2) },
            {
              y: () => (pinnedTop ? travel() : travel() / 2),
              ease: 'none',
              scrollTrigger: {
                trigger: scene,
                start: pinnedTop ? 'top top' : 'top bottom',
                end: 'bottom top',
                scrub: true,
                invalidateOnRefresh: true,
              },
            },
          )
        })

        gsap.utils.toArray('[data-zoom]', root).forEach((el) => {
          const scene = el.closest('[data-scene]') ?? el
          gsap.fromTo(
            el,
            { scale: Number(el.dataset.zoom) },
            { scale: 1, ease: 'none', scrollTrigger: { trigger: scene, start: 'top bottom', end: 'center center', scrub: true } },
          )
        })

        // The hero copy drifts up and fades as the landscape takes over.
        gsap.utils.toArray('[data-hero-fade]', root).forEach((el) => {
          gsap.to(el, {
            yPercent: -18,
            opacity: 0,
            ease: 'none',
            scrollTrigger: { trigger: el.closest('[data-scene]'), start: 'top top', end: '70% top', scrub: true },
          })
        })
      })

      // Opening sequence (once, on load).
      const intro = gsap.utils.toArray('[data-hero-intro] > *', root)
      if (intro.length) {
        gsap.from(intro, { opacity: 0, y: 28, duration: 0.9, ease: 'power3.out', stagger: 0.12, delay: 0.15 })
      }

      gsap.utils.toArray('.reveal', root).forEach((el) => {
        if (el.closest('[data-stagger]')) return
        gsap.from(el, {
          opacity: 0,
          y: 36,
          duration: 0.8,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        })
      })

      gsap.utils.toArray('[data-stagger]', root).forEach((group) => {
        const items = group.querySelectorAll(':scope > .reveal, :scope > * > .reveal')
        if (!items.length) return
        gsap.from(items, {
          opacity: 0,
          y: 44,
          scale: 0.97,
          duration: 0.8,
          ease: 'power3.out',
          stagger: 0.12,
          scrollTrigger: { trigger: group, start: 'top 85%', once: true },
        })
      })
    }, root)

    // Late content (map card, statistics) changes the page height: recompute trigger positions.
    // Debounced: a refresh measures every trigger, so do it once the height has settled.
    let lastH = root.offsetHeight
    let timer = 0
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (root.offsetHeight === lastH) return
            lastH = root.offsetHeight
            clearTimeout(timer)
            timer = setTimeout(() => ScrollTrigger.refresh(), 200)
          })
        : null
    ro?.observe(root)

    return () => {
      clearTimeout(timer)
      ro?.disconnect()
      ctx.revert()
      mm.revert()
      if (tick) gsap.ticker.remove(tick)
      lenis?.destroy()
    }
  }, [reduced, scopeRef])
}
