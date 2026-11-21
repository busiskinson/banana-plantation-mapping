import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from './App.jsx'

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

test('renders the site name', () => {
  renderAt('/about')
  expect(screen.getAllByText(/Banana Plantation Mapping/i).length).toBeGreaterThan(0)
})

test('unknown routes show a not-found page', () => {
  renderAt('/nowhere')
  expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
})

test('the removed Research page address shows the not-found page', () => {
  renderAt('/research')
  expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
})

test('the drawing store sits above the routes, so leaving the portal (e.g. to the public map) keeps it', async () => {
  const { readFileSync } = await import('node:fs')
  const { resolve } = await import('node:path')
  const app = readFileSync(resolve(__dirname, 'App.jsx'), 'utf8')
  const layout = readFileSync(resolve(__dirname, 'portal/PortalLayout.jsx'), 'utf8')
  expect(app).toMatch(/<DrawDraftProvider>\s*<Routes>/)
  expect(layout).not.toMatch(/DrawDraftProvider/)
})
