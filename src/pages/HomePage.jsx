import { useRef } from 'react'
import VideoHero from '../components/home/VideoHero.jsx'
import StudyAreaSection from '../components/home/StudyAreaSection.jsx'
import AboutTeaser from '../components/home/AboutTeaser.jsx'
import useScrollReveal from '../hooks/useScrollReveal.js'
import './HomePage.css'

export default function HomePage() {
  const scope = useRef(null)
  useScrollReveal(scope)
  return (
    <div ref={scope}>
      <VideoHero src="/media/hero.mp4" poster="/media/hero-poster.jpg" finalFrame="/media/hero-final.jpg" />
      <StudyAreaSection />
      <AboutTeaser />
    </div>
  )
}
