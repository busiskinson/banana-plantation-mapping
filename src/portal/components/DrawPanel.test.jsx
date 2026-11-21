import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useReducer, useState } from 'react'
import { transformTranslate } from '@turf/turf'
import { beforeEach, expect, test, vi } from 'vitest'
import { loadBoundaries, loadPlantations } from '../../test/fixtures.js'
import { draftReducer, todayISO } from '../../lib/draw/drawDraft.js'

const svc = vi.hoisted(() => ({ calls: [], files: [], args: [] }))
vi.mock('../../services/portal-service.js', () => ({
  uploadOriginalFile: async (file) => {
    svc.calls.push('upload')
    svc.files.push(file)
    return `u/tmp/${file.name}`
  },
  createAndSubmitDataset: async (args) => {
    svc.calls.push('createAndSubmit')
    svc.args.push(args)
    return { id: 'ds1' }
  },
}))

const plants = loadPlantations().features
const LOMBOG = plants.find((f) => f.properties.barangay === 'Lombog').geometry
const AT_SEA = transformTranslate({ type: 'Feature', properties: {}, geometry: LOMBOG }, 60, 90).geometry

// Stand-in for the Leaflet map: buttons that "draw" known shapes and report what the panel passes in.
vi.mock('./DrawMap.jsx', () => ({
  default: (p) => (
    <div data-testid="draw-map" data-drawing={String(p.drawing)} data-fields={p.fields.map((f) => `${f.id}:${f.hasError}`).join(',')}>
      <button type="button" onClick={() => p.onCreate(LOMBOG)}>mock draw Lombog</button>
      <button type="button" onClick={() => p.onCreate(AT_SEA)}>mock draw at sea</button>
      <button type="button" onClick={() => p.onDrawEnd?.()}>mock draw ended</button>
    </div>
  ),
}))

const { default: DrawPanel } = await import('./DrawPanel.jsx')
const boundaries = loadBoundaries()
const SOURCES = [
  { id: 'src-demo', name: 'Demonstration data', type: 'demo' },
  { id: 'src-gps', name: 'Field GPS', type: 'field_gps' },
]

function Harness({ onSubmitted = () => {} }) {
  const [draft, dispatch] = useReducer(draftReducer, { fields: [] })
  const [meta, setMeta] = useState({ name: null, sourceId: null })
  return <DrawPanel boundaries={boundaries} sources={SOURCES} draft={draft} dispatch={dispatch} meta={meta} setMeta={setMeta} onSubmitted={onSubmitted} />
}

beforeEach(() => {
  svc.calls.length = 0
  svc.files.length = 0
  svc.args.length = 0
})

test('Draw field starts drawing; Undo point and Finish only work while drawing', async () => {
  const user = userEvent.setup()
  render(<Harness />)
  expect(screen.getByRole('button', { name: 'Undo point' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Finish' })).toBeDisabled()
  await user.click(screen.getByRole('button', { name: 'Draw field' }))
  expect(screen.getByTestId('draw-map')).toHaveAttribute('data-drawing', 'true')
  expect(screen.getByRole('button', { name: 'Undo point' })).toBeEnabled()
  expect(screen.getByRole('button', { name: 'Finish' })).toBeEnabled()
})

test('a drawn field gets its barangay, today’s date and area; details can be edited and the field deleted', async () => {
  const user = userEvent.setup()
  render(<Harness />)
  await user.click(screen.getByRole('button', { name: 'Draw field' }))
  await user.click(screen.getByRole('button', { name: 'mock draw Lombog' }))
  const field = screen.getByRole('group', { name: 'Field 1' })
  expect(within(field).getByLabelText('Barangay')).toHaveValue('Lombog')
  expect(within(field).getByLabelText('Date collected')).toHaveValue(todayISO())
  expect(within(field).getByText(/\d+\.\d{2} ha/)).toBeInTheDocument()
  expect(screen.getByTestId('draw-map')).toHaveAttribute('data-drawing', 'false')
  await user.selectOptions(within(field).getByLabelText('Variety'), 'Lakatan')
  expect(within(field).getByLabelText('Variety')).toHaveValue('Lakatan')
  await user.click(within(field).getByRole('button', { name: 'Delete field' }))
  expect(screen.queryByRole('group', { name: 'Field 1' })).toBeNull()
})

test('a field outside Guindulman is flagged and blocks Submit', async () => {
  const user = userEvent.setup()
  render(<Harness />)
  await user.click(screen.getByRole('button', { name: 'mock draw at sea' }))
  const field = screen.getByRole('group', { name: 'Field 1' })
  expect(within(field).getByText('Polygon is outside the Guindulman boundary.')).toBeInTheDocument()
  expect(screen.getByTestId('draw-map').getAttribute('data-fields')).toMatch(/:true$/)
  expect(screen.getByRole('button', { name: 'Submit for review' })).toBeDisabled()
})

test('Submit sends the drawn fields down the normal upload path to Verification', async () => {
  const user = userEvent.setup()
  const onSubmitted = vi.fn()
  render(<Harness onSubmitted={onSubmitted} />)
  await user.click(screen.getByRole('button', { name: 'mock draw Lombog' }))
  expect(screen.getByLabelText('Dataset name')).toHaveValue(`Drawn fields ${todayISO()}`)
  expect(screen.getByLabelText('Data source')).toHaveValue('src-gps')
  await user.click(screen.getByRole('button', { name: 'Submit for review' }))
  await waitFor(() => expect(svc.calls).toEqual(['upload', 'createAndSubmit']))
  expect(svc.files[0].name).toBe(`drawn-fields-${todayISO()}.geojson`)
  expect(svc.args[0]).toMatchObject({ name: `Drawn fields ${todayISO()}`, dataSourceId: 'src-gps', fileFormat: 'geojson', originalFilePath: `u/tmp/drawn-fields-${todayISO()}.geojson` })
  expect(svc.args[0].features.features).toHaveLength(1)
  expect(svc.args[0].features.features[0].properties).toMatchObject({ barangay_psgc: 'PH0701223016' })
  expect(onSubmitted).toHaveBeenCalledWith({ name: `Drawn fields ${todayISO()}`, count: 1 })
  expect(screen.queryByRole('group', { name: 'Field 1' })).toBeNull()
})

test('DEMO in remarks forces the demonstration source rule', async () => {
  const user = userEvent.setup()
  render(<Harness />)
  await user.click(screen.getByRole('button', { name: 'mock draw Lombog' }))
  await user.type(within(screen.getByRole('group', { name: 'Field 1' })).getByLabelText('Remarks'), 'DEMO test')
  await user.selectOptions(screen.getByLabelText('Data source'), 'src-gps')
  expect(screen.getByText(/This is DEMO data\. Choose the "Demonstration data" source/)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Submit for review' })).toBeDisabled()
})

test('if the map ends drawing on its own, the buttons leave drawing mode too', async () => {
  const user = userEvent.setup()
  render(<Harness />)
  await user.click(screen.getByRole('button', { name: 'Draw field' }))
  expect(screen.getByRole('button', { name: 'Cancel drawing' })).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'mock draw ended' }))
  expect(screen.getByRole('button', { name: 'Draw field' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Undo point' })).toBeDisabled()
})

test('a loading error is explained on the Draw tab too', () => {
  render(<DrawPanel boundaries={null} sources={SOURCES} draft={{ fields: [] }} dispatch={() => {}} meta={{ name: null, sourceId: null }} setMeta={() => {}} onSubmitted={() => {}} loadError="Could not load the barangay boundaries." />)
  expect(screen.getByRole('alert')).toHaveTextContent('Could not load the barangay boundaries.')
})
