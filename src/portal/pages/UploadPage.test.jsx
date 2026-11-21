import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, test, vi } from 'vitest'
import { loadBoundaries } from '../../test/fixtures.js'

const svc = vi.hoisted(() => ({
  calls: [],
  createDataset: null,
}))

vi.mock('../components/PreviewMap.jsx', () => ({ default: () => <div data-testid="preview-map" /> }))
vi.mock('../components/DrawMap.jsx', () => ({ default: () => <div data-testid="draw-map" /> }))
vi.mock('../../services/map-service.js', async (orig) => ({ ...(await orig()), getBoundaries: async () => loadBoundaries() }))
vi.mock('../../services/portal-service.js', () => ({
  listDataSources: async () => [
    { id: 'src-demo', name: 'Demonstration data', type: 'demo' },
    { id: 'src-gps', name: 'Field GPS', type: 'field_gps' },
  ],
  uploadOriginalFile: async (file) => {
    svc.calls.push('upload')
    return `u/tmp/${file.name}`
  },
  createAndSubmitDataset: async (args) => {
    svc.calls.push('createAndSubmit')
    return svc.createDataset(args)
  },
}))

const { default: UploadPage } = await import('./UploadPage.jsx')
const { default: DrawDraftProvider } = await import('../DrawDraftProvider.jsx')

const square = (x, y) => ({ type: 'Polygon', coordinates: [[[x, y], [x + 0.001, y], [x + 0.001, y + 0.001], [x, y + 0.001], [x, y]]] })
const geojsonFile = (features, name) =>
  new File([JSON.stringify({ type: 'FeatureCollection', features })], name, { type: 'application/geo+json' })

const VALID = geojsonFile(
  [{ type: 'Feature', properties: { barangay: 'Bato', date_collected: '2026-03-01', plantation_code: 'G-1' }, geometry: square(124.48, 9.772) }],
  'gps-survey.geojson',
)
const INVALID = geojsonFile(
  [
    { type: 'Feature', properties: { barangay: 'Bato', date_collected: '2026-03-01' }, geometry: square(124.6, 9.7) },
    { type: 'Feature', properties: { barangay: 'Bato' }, geometry: square(124.48, 9.772) },
  ],
  'bad.geojson',
)

function renderPage() {
  return render(
    <MemoryRouter>
      <DrawDraftProvider>
        <UploadPage />
      </DrawDraftProvider>
    </MemoryRouter>,
  )
}

async function choose(file) {
  const input = await screen.findByLabelText('Choose a plantation file')
  await waitFor(() => expect(input).toBeEnabled()) // enabled once boundaries + sources load
  await userEvent.upload(input, file)
}

beforeEach(() => {
  svc.calls = []
  svc.createDataset = async () => 'ds-1'
})

test('an invalid file lists every error and cannot be submitted', async () => {
  renderPage()
  await choose(INVALID)
  expect(await screen.findByText('Polygon is outside the Guindulman boundary.')).toBeInTheDocument()
  expect(screen.getByText('Missing or invalid "date_collected" (use YYYY-MM-DD).')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Submit for review' })).toBeDisabled()
})

test('a valid file uploads the original, then creates and submits it in one call', async () => {
  renderPage()
  await choose(VALID)
  expect(await screen.findByTestId('preview-map')).toBeInTheDocument()
  const name = screen.getByLabelText('Dataset name')
  expect(name).toHaveValue('gps-survey')
  await userEvent.click(screen.getByRole('button', { name: 'Submit for review' }))
  expect(await screen.findByText('Submitted for review')).toBeInTheDocument()
  expect(svc.calls).toEqual(['upload', 'createAndSubmit'])
  expect(screen.getByRole('link', { name: /verification/i })).toHaveAttribute('href', '/portal/verification')
})

test('a server error is shown and the form stays filled', async () => {
  svc.createDataset = async () => {
    throw new Error('Feature 1: polygon does not lie in the stated barangay.')
  }
  renderPage()
  await choose(VALID)
  await screen.findByTestId('preview-map')
  await userEvent.click(screen.getByRole('button', { name: 'Submit for review' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Feature 1: polygon does not lie in the stated barangay.')
  expect(screen.getByLabelText('Dataset name')).toHaveValue('gps-survey')
})

test('a DEMO file is labelled and defaults to the Demonstration data source', async () => {
  renderPage()
  await choose(
    geojsonFile(
      [{ type: 'Feature', properties: { barangay: 'Bato', date_collected: '2026-03-01', remarks: 'DEMO upload file – not actual data' }, geometry: square(124.48, 9.772) }],
      'demo-plantations.geojson',
    ),
  )
  await screen.findByTestId('preview-map')
  expect(screen.getByLabelText('Data source')).toHaveValue('src-demo')
  expect(within(screen.getByTestId('upload-summary')).getByText('Demonstration data')).toBeInTheDocument()
})

test('an unreadable file shows the reader message', async () => {
  renderPage()
  await choose(new File(['hello'], 'notes.txt', { type: 'text/plain' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Unsupported file type ".txt"')
})

test('the file picker is cleared so the same (fixed) file can be chosen again', async () => {
  renderPage()
  await choose(VALID)
  await screen.findByTestId('preview-map')
  expect(screen.getByLabelText('Choose a plantation file')).toHaveValue('')
})

test('a DEMO file cannot be submitted under a non-demo data source', async () => {
  renderPage()
  await choose(
    geojsonFile(
      [{ type: 'Feature', properties: { barangay: 'Bato', date_collected: '2026-03-01', remarks: 'DEMO upload file – not actual data' }, geometry: square(124.48, 9.772) }],
      'demo-plantations.geojson',
    ),
  )
  await screen.findByTestId('preview-map')
  await userEvent.selectOptions(screen.getByLabelText('Data source'), 'src-gps')
  expect(screen.getByText('This is a DEMO file. Choose the "Demonstration data" source so it stays labelled as demonstration data.')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Submit for review' })).toBeDisabled()
})

test('Upload Data has two tabs: Upload a file (default) and Draw on map', async () => {
  const user = userEvent.setup()
  renderPage()
  const fileTab = await screen.findByRole('tab', { name: 'Upload a file' })
  expect(fileTab).toHaveAttribute('aria-selected', 'true')
  await user.click(screen.getByRole('tab', { name: 'Draw on map' }))
  expect(screen.getByRole('tab', { name: 'Draw on map' })).toHaveAttribute('aria-selected', 'true')
  expect(screen.getByRole('button', { name: 'Draw field' })).toBeInTheDocument()
  expect(screen.queryByLabelText('Choose a plantation file')).toBeNull()
})
