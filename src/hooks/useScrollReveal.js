import { useLayoutEffect } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import usePrefersReducedMotion from './usePrefersReducedMotion.js'

gsap.registerPlugin(ScrollTrigger)

/**
 * Fades/slides `.reveal` descendants of `scopeRef` in as they scroll into view.
 * Disabled under prefers-reduced-motion (content simply shows).
 */
export default function useScrollReveal(scopeRef, deps = []) {
  const reduced = usePrefersReducedMotion()
  useLayoutEffect(() => {
    if (reduced || !scopeRef.current) return undefined
    const ctx = gsap.context(() => {
      gsap.utils.toArray('.reveal').forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 24,
          duration: 0.45,
          ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 85%', once: true },
        })
      })
    }, scopeRef)
    return () => ctx.revert()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, ...deps])
}
