import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import HeroSection from '../components/home/HeroSection.jsx'
import FeatureCards from '../components/home/FeatureCards.jsx'
import StudyAreaSection from '../components/home/StudyAreaSection.jsx'
import HowItWorks from '../components/home/HowItWorks.jsx'
import StatisticsSection from '../components/home/StatisticsSection.jsx'
import useScrollReveal from '../hooks/useScrollReveal.js'
import './HomePage.css'

export default function HomePage() {
  const scope = useRef(null)
  useScrollReveal(scope)
  const { hash } = useLocation()

  // /#statistics (e.g. from another page): land on the statistics section.
  useEffect(() => {
    if (hash !== '#statistics') return
    scope.current?.querySelector('#statistics')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [hash])
  return (
    <div ref={scope}>
      <HeroSection />
      <StatisticsSection />
      <FeatureCards />
      <StudyAreaSection />
      <HowItWorks />
    </div>
  )
}
