import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'

const svc = vi.hoisted(() => ({ calls: [], data: null, downloads: [] }))
vi.mock('../../services/portal-service.js', () => ({
  getReportData: async (opts) => {
    svc.calls.push(opts)
    return svc.data(opts)
  },
}))
vi.mock('../../lib/csv.js', async (orig) => ({
  ...(await orig()),
  downloadCSV: (filename, csv) => svc.downloads.push([filename, csv]),
}))

const { default: ReportsPage } = await import('./ReportsPage.jsx')

const empty = () => ({ byBarangay: [], byStatus: { DRAFT: 0, PENDING: 0, APPROVED: 0, REJECTED: 0, ARCHIVED: 0 }, datasets: [], hasDemo: false })
const withData = ({ includeDemo }) => ({
  byBarangay: [
    { barangay: 'Bato', area_ha: 3.5, records: 2 },
    { barangay: 'Casbu', area_ha: 1.25, records: 1 },
  ],
  byStatus: { DRAFT: 0, PENDING: 1, APPROVED: 2, REJECTED: 0, ARCHIVED: 0 },
  datasets: [{ name: 'Survey', status: 'APPROVED', source: 'Field GPS', features: 3, area_ha: 4.75, submitted_at: null, reviewed_at: null, is_demo: includeDemo }],
  hasDemo: includeDemo,
})

beforeEach(() => {
  svc.calls = []
  svc.downloads = []
})

test('with no approved data: an empty state, no chart, and CSV still has headers', async () => {
  svc.data = empty
  render(<ReportsPage />)
  expect(await screen.findByText('No approved plantation data yet.')).toBeInTheDocument()
  expect(screen.queryByRole('img', { name: /area by barangay/i })).toBeNull()
  await userEvent.click(screen.getAllByRole('button', { name: /download csv/i })[0])
  expect(svc.downloads[0]).toEqual(['area-by-barangay.csv', 'Barangay,Area (ha),Records\r\n'])
})

test('shows the chart and table; demo data only when asked, and labelled', async () => {
  svc.data = withData
  render(<ReportsPage />)
  expect(await screen.findByRole('img', { name: 'Area by barangay: Bato 3.50 ha, Casbu 1.25 ha' })).toBeInTheDocument()
  expect(svc.calls[0]).toEqual({ includeDemo: false })
  expect(screen.queryByText('Demonstration data')).toBeNull()
  await userEvent.click(screen.getByLabelText('Include demonstration data'))
  expect(svc.calls.at(-1)).toEqual({ includeDemo: true })
  expect(await screen.findAllByText('Demonstration data')).not.toHaveLength(0)
})

test('accuracy assessment shows the honest empty state', async () => {
  svc.data = empty
  render(<ReportsPage />)
  expect(await screen.findByText('Accuracy assessment data has not yet been provided.')).toBeInTheDocument()
})
