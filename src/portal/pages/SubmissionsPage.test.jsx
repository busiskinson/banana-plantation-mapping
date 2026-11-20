import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, test, vi } from 'vitest'

const svc = vi.hoisted(() => ({ subs: [], calls: [] }))
vi.mock('../../services/portal-service.js', () => ({
  listMySubmissions: async () => svc.subs,
  getDatasetFeatures: async () => ({
    type: 'FeatureCollection',
    features: [{ type: 'Feature', geometry: null, properties: { id: 'p1', plantation_code: 'G-1', barangay: 'Bato', area_ha: 1.2, date_collected: '2026-03-01', remarks: null } }],
  }),
  updatePlantation: async (...a) => svc.calls.push(['updatePlantation', ...a]),
  submitDataset: async (id) => {
    svc.calls.push(['submitDataset', id])
    svc.subs = []
  },
}))

const { default: SubmissionsPage } = await import('./SubmissionsPage.jsx')
const renderPage = () => render(<MemoryRouter><SubmissionsPage /></MemoryRouter>)

beforeEach(() => {
  svc.subs = []
  svc.calls = []
})

test('says so when there is nothing to fix', async () => {
  renderPage()
  expect(await screen.findByText('You have no draft or rejected submissions.')).toBeInTheDocument()
})

test('shows the rejection reason, lets you edit a record and resubmit', async () => {
  svc.subs = [{ id: 'ds-1', name: 'GPS survey', status: 'REJECTED', review_reason: 'Wrong date', reviewed_at: '2026-11-20T02:00:00Z', feature_count: 1, is_demo: false }]
  renderPage()
  expect(await screen.findByText('Wrong date')).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'Edit records' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Edit G-1' }))
  const dialog = screen.getByRole('dialog', { name: 'Edit record G-1' })
  const date = within(dialog).getByLabelText('Date collected')
  await userEvent.clear(date)
  await userEvent.type(date, '2026-03-05')
  await userEvent.type(within(dialog).getByLabelText('Remarks'), 'date corrected')
  await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
  expect(svc.calls[0]).toEqual(['updatePlantation', 'p1', { plantationCode: 'G-1', dateCollected: '2026-03-05', remarks: 'date corrected' }])

  await userEvent.click(screen.getByRole('button', { name: 'Resubmit' }))
  expect(svc.calls.at(-1)).toEqual(['submitDataset', 'ds-1'])
  expect(await screen.findByRole('status')).toHaveTextContent('“GPS survey” was resubmitted for review.')
})
