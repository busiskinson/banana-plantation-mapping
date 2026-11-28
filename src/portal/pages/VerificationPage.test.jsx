import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, test, vi } from 'vitest'
import { AuthContext } from '../../auth/AuthContext.js'
import { loadBoundaries } from '../../test/fixtures.js'

const svc = vi.hoisted(() => ({ pending: [], listCalls: 0, review: [], fail: false }))

vi.mock('../components/PreviewMap.jsx', () => ({ default: () => <div data-testid="preview-map" /> }))
vi.mock('../../services/map-service.js', async (orig) => ({ ...(await orig()), getBoundaries: async () => loadBoundaries() }))
vi.mock('../../services/portal-service.js', () => ({
  listDatasets: async () => {
    svc.listCalls += 1
    if (svc.fail) throw new Error('Could not load datasets.')
    return svc.pending
  },
  getDatasetFeatures: async () => ({
    type: 'FeatureCollection',
    features: [{ type: 'Feature', properties: { id: 'p1', plantation_code: 'G-1', barangay: 'Bato', area_ha: 1.2, date_collected: '2026-03-01', is_demo: false }, geometry: null }],
  }),
  reviewDataset: async (...args) => {
    svc.review.push(args)
    svc.pending = []
  },
}))

const { default: VerificationPage } = await import('./VerificationPage.jsx')

const dataset = (over = {}) => ({
  id: 'ds-1', name: 'GPS survey March', status: 'PENDING', uploaded_by: 'someone-else', uploaded_by_name: 'Ana',
  submitted_at: '2026-03-02T08:00:00Z', feature_count: 1, total_area_ha: 1.2, data_source_name: 'Field GPS', is_demo: false,
  ...over,
})

function renderPage() {
  return render(
    <AuthContext.Provider value={{ status: 'signedIn', user: { id: 'me' }, profile: { id: 'me', role: 'agriculturist' }, signIn: vi.fn(), signOut: vi.fn() }}>
      <MemoryRouter>
        <VerificationPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

beforeEach(() => {
  svc.pending = []
  svc.listCalls = 0
  svc.review = []
})

test('says so when nothing is waiting', async () => {
  renderPage()
  expect(await screen.findByText('No datasets are waiting for review.')).toBeInTheDocument()
})

test('warns before a self-approval', async () => {
  svc.pending = [dataset({ uploaded_by: 'me' })]
  renderPage()
  expect(await screen.findByText('You uploaded this dataset — approving it will be recorded as self-approved.')).toBeInTheDocument()
})

test('approving calls the review RPC and refreshes the list', async () => {
  svc.pending = [dataset()]
  renderPage()
  await userEvent.click(await screen.findByRole('button', { name: 'Approve' }))
  expect(svc.review).toEqual([['ds-1', 'APPROVED']])
  expect(await screen.findByText('No datasets are waiting for review.')).toBeInTheDocument()
  expect(svc.listCalls).toBe(2)
  expect(screen.getByRole('status')).toHaveTextContent('Approved “GPS survey March”.')
})

test('rejecting asks for a reason and sends it', async () => {
  svc.pending = [dataset()]
  renderPage()
  await userEvent.click(await screen.findByRole('button', { name: 'Reject' }))
  await userEvent.type(screen.getByLabelText('Reason for rejection'), 'Overlaps road')
  await userEvent.click(screen.getByRole('button', { name: 'Confirm rejection' }))
  expect(svc.review).toEqual([['ds-1', 'REJECTED', 'Overlaps road']])
})

test('if the list fails to load, the error shows and no endless "Loading" line stays', async () => {
  svc.fail = true
  try {
    renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load datasets.')
    expect(screen.queryByText(/Loading submissions/)).toBeNull()
  } finally {
    svc.fail = false
  }
})
