import { useRef } from 'react'
import HeroSection from '../components/home/HeroSection.jsx'
import FeatureCards from '../components/home/FeatureCards.jsx'
import StudyAreaSection from '../components/home/StudyAreaSection.jsx'
import HowItWorks from '../components/home/HowItWorks.jsx'
import useScrollReveal from '../hooks/useScrollReveal.js'
import './HomePage.css'

export default function HomePage() {
  const scope = useRef(null)
  useScrollReveal(scope)
  return (
    <div ref={scope}>
      <HeroSection />
      <FeatureCards />
      <StudyAreaSection />
      <HowItWorks />
    </div>
  )
}
