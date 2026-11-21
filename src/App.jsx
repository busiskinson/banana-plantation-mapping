import { Route, Routes } from 'react-router-dom'
import PublicLayout from './components/layout/PublicLayout.jsx'
import HomePage from './pages/HomePage.jsx'
import MapPage from './pages/MapPage.jsx'
import AboutPage from './pages/AboutPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RequireRole from './auth/RequireRole.jsx'
import PortalLayout from './portal/PortalLayout.jsx'
import OverviewPage from './portal/pages/OverviewPage.jsx'
import UploadPage from './portal/pages/UploadPage.jsx'
import VerificationPage from './portal/pages/VerificationPage.jsx'
import RecordsPage from './portal/pages/RecordsPage.jsx'
import AccountPage from './portal/pages/AccountPage.jsx'
import ReportsPage from './portal/pages/ReportsPage.jsx'
import ActivityPage from './portal/pages/ActivityPage.jsx'
import SubmissionsPage from './portal/pages/SubmissionsPage.jsx'
import UsersPage from './portal/pages/admin/UsersPage.jsx'
import SettingsPage from './portal/pages/admin/SettingsPage.jsx'
import DrawDraftProvider from './portal/DrawDraftProvider.jsx'

export default function App() {
  return (
    // The drawing store sits above the routes so leaving the portal (e.g. to the public map) keeps it.
    <DrawDraftProvider>
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      {/* The map is full-bleed with its own slim header (no footer). */}
      <Route path="map" element={<MapPage />} />
      {/* Portal: UI guard here; the database enforces the same rules with RLS. */}
      <Route
        path="portal"
        element={
          <RequireRole roles={['agriculturist', 'admin']}>
            <PortalLayout />
          </RequireRole>
        }
      >
        <Route index element={<OverviewPage />} />
        <Route path="upload" element={<UploadPage />} />
        <Route path="verification" element={<VerificationPage />} />
        <Route path="records" element={<RecordsPage />} />
        <Route path="account" element={<AccountPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="activity" element={<ActivityPage />} />
        <Route path="submissions" element={<SubmissionsPage />} />
        <Route
          path="admin/users"
          element={
            <RequireRole roles={['admin']}>
              <UsersPage />
            </RequireRole>
          }
        />
        <Route
          path="admin/settings"
          element={
            <RequireRole roles={['admin']}>
              <SettingsPage />
            </RequireRole>
          }
        />
      </Route>
    </Routes>
    </DrawDraftProvider>
  )
}
