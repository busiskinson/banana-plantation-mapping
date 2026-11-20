import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import AboutPage from './AboutPage.jsx'

test('the upload-to-publish workflow is clearly labelled as planned, not yet available', () => {
  render(
    <MemoryRouter>
      <AboutPage />
    </MemoryRouter>,
  )
  expect(screen.getByRole('heading', { level: 2, name: /From upload to public map/ })).toHaveTextContent(/planned/i)
  expect(screen.getByText(/not yet available in this prototype/i)).toBeInTheDocument()
})
