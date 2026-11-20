import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ResearchPage from './ResearchPage.jsx'

function renderPage() {
  return render(
    <MemoryRouter>
      <ResearchPage />
    </MemoryRouter>,
  )
}

const HEADINGS = [
  'Introduction and Rationale',
  'Research Objectives',
  'Scope and Limitations',
  'Study Area',
  'Significance of the Study',
]

test('renders all five research sections with an in-page table of contents', () => {
  renderPage()
  for (const h of HEADINGS) {
    expect(screen.getByRole('heading', { level: 2, name: h })).toBeInTheDocument()
  }
  const toc = screen.getByRole('navigation', { name: /on this page/i })
  const links = within(toc).getAllByRole('link')
  expect(links.map((a) => a.getAttribute('href'))).toEqual([
    '#rationale',
    '#objectives',
    '#scope',
    '#study-area',
    '#significance',
  ])
})

test('shows the accuracy empty state and no fabricated percentages', () => {
  const { container } = renderPage()
  expect(screen.getByText('Accuracy assessment data has not yet been provided.')).toBeInTheDocument()
  expect(container.textContent).not.toMatch(/%/)
})

test('unsupplied sections are clearly marked as placeholders', () => {
  renderPage()
  expect(screen.getAllByText('[To be supplied by the researcher]').length).toBeGreaterThan(0)
})
