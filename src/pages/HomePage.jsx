import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import HeroSection from '../components/home/HeroSection.jsx'
import FeatureCards from '../components/home/FeatureCards.jsx'
import StudyAreaSection from '../components/home/StudyAreaSection.jsx'
import HowItWorks from '../components/home/HowItWorks.jsx'
import StatisticsSection from '../components/home/StatisticsSection.jsx'
import { getPublicPlantations } from '../services/plantation-service.js'
import useScrollReveal from '../hooks/useScrollReveal.js'
import './HomePage.css'

export default function HomePage() {
  const scope = useRef(null)
  useScrollReveal(scope)
  const { hash } = useLocation()
  // One request for the approved plantations, shared by the hero map card and the statistics.
  const [plantations] = useState(() => getPublicPlantations())
  // Only a page opened at /#statistics jumps; later in-page clicks use the browser's smooth anchor scroll.
  const initialHash = useRef(hash)

  // /#statistics (e.g. from another page): land on the statistics section.
  // The hero map and the statistics load after this runs and push the section down, so keep it aligned
  // while the page settles (up to 2 s), and stop as soon as the visitor scrolls themselves.
  useEffect(() => {
    if (initialHash.current !== '#statistics') return undefined
    const root = scope.current
    const go = () => root?.querySelector('#statistics')?.scrollIntoView({ block: 'start', behavior: 'instant' })
    go()
    const ro = typeof ResizeObserver !== 'undefined' && root ? new ResizeObserver(go) : null
    ro?.observe(root)
    const stop = () => {
      ro?.disconnect()
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchstart', stop)
      window.removeEventListener('keydown', stop)
    }
    window.addEventListener('wheel', stop, { passive: true })
    window.addEventListener('touchstart', stop, { passive: true })
    window.addEventListener('keydown', stop)
    const timer = setTimeout(stop, 2000)
    return () => {
      clearTimeout(timer)
      stop()
    }
  }, [])
  return (
    <div ref={scope}>
      <HeroSection plantations={plantations} />
      <StatisticsSection plantations={plantations} />
      <FeatureCards />
      <StudyAreaSection />
      <HowItWorks />
    </div>
  )
}
