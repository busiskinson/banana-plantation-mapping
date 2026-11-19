import { Route, Routes } from 'react-router-dom'
import PublicLayout from './components/layout/PublicLayout.jsx'
import HomePage from './pages/HomePage.jsx'
import ResearchPage from './pages/ResearchPage.jsx'
import MapPage from './pages/MapPage.jsx'
import AboutPage from './pages/AboutPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="research" element={<ResearchPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      {/* The map is full-bleed with its own slim header (no footer). */}
      <Route path="map" element={<MapPage />} />
    </Routes>
  )
}
