import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, test, vi } from 'vitest'

const svc = vi.hoisted(() => ({ stats: null }))
vi.mock('../../services/portal-service.js', () => ({ getPortalStats: async () => svc.stats }))

const { default: OverviewPage } = await import('./OverviewPage.jsx')

const renderPage = () => render(<MemoryRouter><OverviewPage /></MemoryRouter>)
const zero = { byStatus: { DRAFT: 0, PENDING: 0, APPROVED: 0, REJECTED: 0, ARCHIVED: 0 }, approvedAreaHa: 0, approvedRecords: 0, barangaysRepresented: 0, hasDemo: false }

test('shows the six statistics', async () => {
  svc.stats = { ...zero, byStatus: { ...zero.byStatus, PENDING: 2, APPROVED: 3, REJECTED: 1 }, approvedAreaHa: 12.5, approvedRecords: 9, barangaysRepresented: 4 }
  renderPage()
  expect(await screen.findByText('12.50 ha')).toBeInTheDocument()
  for (const label of ['Total mapped area', 'Approved records', 'Barangays represented', 'Pending submissions', 'Approved datasets', 'Rejected datasets']) {
    expect(screen.getByText(label)).toBeInTheDocument()
  }
})

test('labels demonstration data', async () => {
  svc.stats = { ...zero, byStatus: { ...zero.byStatus, APPROVED: 1 }, approvedRecords: 3, hasDemo: true }
  renderPage()
  expect(await screen.findByText('Some approved data is demonstration data.')).toBeInTheDocument()
  expect(screen.getByText('Demonstration data')).toBeInTheDocument()
})

test('explains the empty state', async () => {
  svc.stats = zero
  renderPage()
  expect(await screen.findByText('No verified data yet. Upload a dataset to begin.')).toBeInTheDocument()
})

test('each KPI card has a decorative icon', async () => {
  svc.stats = { ...zero, byStatus: { ...zero.byStatus, APPROVED: 1 }, approvedAreaHa: 1, approvedRecords: 1, barangaysRepresented: 1 }
  const { container } = renderPage()
  await screen.findByText('1.00 ha')
  const cards = container.querySelectorAll('.stat-card')
  expect(cards).toHaveLength(6)
  for (const c of cards) expect(c.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
})
