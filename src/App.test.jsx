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
