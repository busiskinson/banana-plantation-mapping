import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import InfoPanel from './InfoPanel.jsx'

const plantation = {
  type: 'plantation',
  feature: {
    properties: {
      id: 'p3',
      plantation_code: 'DEMO-003',
      barangay: 'Bato',
      area_ha: 1.23,
      date_collected: '2026-03-04',
      status: 'MOCK',
      is_demo: true,
      source: 'Demonstration data – not an actual plantation',
    },
  },
}
const barangay = {
  type: 'barangay',
  feature: { properties: { name: 'Bato', psgc_code: 'PH0701223002' } },
  plantationCount: 2,
}

function setWidth(mobile) {
  window.matchMedia = vi.fn().mockImplementation((q) => ({
    matches: mobile && q.includes('max-width'),
    media: q,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
}

test('plantation details show the code and a demonstration badge', () => {
  setWidth(false)
  render(<InfoPanel selection={plantation} onClose={() => {}} />)
  expect(screen.getByText('DEMO-003')).toBeInTheDocument()
  expect(screen.getByText('Demonstration data')).toBeInTheDocument()
  expect(screen.getByText('1.23 ha')).toBeInTheDocument()
})

test('barangay details show the name, PSGC code and sample plantation count', () => {
  setWidth(false)
  render(<InfoPanel selection={barangay} onClose={() => {}} />)
  expect(screen.getByRole('heading', { name: 'Bato' })).toBeInTheDocument()
  expect(screen.getByText('PH0701223002')).toBeInTheDocument()
  expect(screen.getByText('2')).toBeInTheDocument()
})

test('a barangay count derived from demonstration data carries the demo badge', () => {
  setWidth(false)
  render(<InfoPanel selection={{ ...barangay, countIsDemo: true }} onClose={() => {}} />)
  expect(screen.getByText('Demonstration data')).toBeInTheDocument()
})

test('on a phone the panel is a closable bottom sheet', () => {
  setWidth(true)
  const onClose = vi.fn()
  render(<InfoPanel selection={plantation} onClose={onClose} />)
  expect(screen.getByTestId('info-panel')).toHaveClass('info-panel--sheet')
  screen.getByRole('button', { name: 'Close details' }).click()
  expect(onClose).toHaveBeenCalled()
})

test('renders nothing without a selection', () => {
  setWidth(false)
  const { container } = render(<InfoPanel selection={null} onClose={() => {}} />)
  expect(container).toBeEmptyDOMElement()
})

test('plantation details show the banana variety, or "Not recorded" when missing', () => {
  setWidth(false)
  const withVariety = { ...plantation, feature: { properties: { ...plantation.feature.properties, variety: 'Lakatan' } } }
  const { unmount } = render(<InfoPanel selection={withVariety} onClose={() => {}} />)
  expect(screen.getByText('Variety')).toBeInTheDocument()
  expect(screen.getByText('Lakatan')).toBeInTheDocument()
  unmount()
  render(<InfoPanel selection={plantation} onClose={() => {}} />)
  expect(screen.getByText('Not recorded')).toBeInTheDocument()
})

test('barangay details list each plantation area with code, variety and hectares', () => {
  setWidth(false)
  const areas = [
    { id: 'a', plantation_code: 'DEMO-001', variety: 'Lakatan', area_ha: 1.2 },
    { id: 'b', plantation_code: 'DEMO-002', variety: 'Saba (Cardaba)', area_ha: 0.456 },
  ]
  render(<InfoPanel selection={{ ...barangay, areas }} onClose={() => {}} />)
  expect(screen.getByText('Plantation areas')).toBeInTheDocument()
  const items = screen.getAllByRole('listitem').map((li) => li.textContent)
  expect(items).toEqual(['DEMO-001 · Lakatan · 1.20 ha', 'DEMO-002 · Saba (Cardaba) · 0.46 ha'])
})

test('a barangay with no plantation areas shows 0 and no list', () => {
  setWidth(false)
  render(<InfoPanel selection={{ ...barangay, plantationCount: 0, areas: [] }} onClose={() => {}} />)
  expect(screen.getByText('0')).toBeInTheDocument()
  expect(screen.queryByRole('list')).toBeNull()
})

const NOTE = 'Calculated from boundary data — not official statistics'

test('barangay panel shows calculated area, perimeter and neighbouring barangays', () => {
  setWidth(false)
  const measurements = { areaKm2: 12.3456, perimeterKm: 18.2, neighbours: ['Biabas', 'Mayuga'] }
  render(<InfoPanel selection={{ ...barangay, measurements }} onClose={() => {}} />)
  expect(screen.getByText('12.35 km² · 1,234.56 ha')).toBeInTheDocument()
  expect(screen.getByText('18.20 km')).toBeInTheDocument()
  expect(screen.getByText('Biabas, Mayuga')).toBeInTheDocument()
  expect(screen.getByText(NOTE)).toBeInTheDocument()
})

test('plantation panel shows calculated area, perimeter and the share inside its barangay', () => {
  setWidth(false)
  const measurements = { areaHa: 3.1749, perimeterM: 712.4, sharePct: 99.97 }
  render(<InfoPanel selection={{ ...plantation, measurements }} onClose={() => {}} />)
  expect(screen.getByText('Calculated area')).toBeInTheDocument()
  expect(screen.getByText('3.17 ha', { selector: '.info-panel__calc dd' })).toBeInTheDocument()
  expect(screen.getByText('712 m')).toBeInTheDocument()
  expect(screen.getByText('100%')).toBeInTheDocument()
  expect(screen.queryByText('Partly outside its barangay')).toBeNull()
  expect(screen.getByText(NOTE)).toBeInTheDocument()
})

test('a plantation partly outside its barangay is flagged', () => {
  setWidth(false)
  const measurements = { areaHa: 1, perimeterM: 400, sharePct: 80 }
  render(<InfoPanel selection={{ ...plantation, measurements }} onClose={() => {}} />)
  expect(screen.getByText('80%')).toBeInTheDocument()
  expect(screen.getByText('Partly outside its barangay')).toBeInTheDocument()
})

test('Escape closes the details panel', async () => {
  setWidth(false)
  const onClose = vi.fn()
  render(<InfoPanel selection={barangay} onClose={onClose} />)
  await userEvent.setup().keyboard('{Escape}')
  expect(onClose).toHaveBeenCalledTimes(1)
})

test('Escape typed in a text field (e.g. clearing the search) does not close the panel', async () => {
  setWidth(false)
  const onClose = vi.fn()
  render(
    <>
      <input aria-label="Search" />
      <InfoPanel selection={barangay} onClose={onClose} />
    </>,
  )
  const user = userEvent.setup()
  await user.click(screen.getByLabelText('Search'))
  await user.keyboard('{Escape}')
  expect(onClose).not.toHaveBeenCalled()
})

function Harness() {
  const [sel, setSel] = useState(null)
  return (
    <>
      <button type="button" onClick={() => setSel(barangay)}>Open Bato</button>
      <InfoPanel selection={sel} onClose={() => setSel(null)} />
    </>
  )
}

test('closing with the button puts focus back where it was', async () => {
  setWidth(false)
  const user = userEvent.setup()
  render(<Harness />)
  await user.click(screen.getByRole('button', { name: 'Open Bato' }))
  await user.click(screen.getByRole('button', { name: 'Close details' }))
  expect(screen.queryByTestId('info-panel')).toBeNull()
  expect(screen.getByRole('button', { name: 'Open Bato' })).toHaveFocus()
})

test('closing with Escape puts focus back where it was', async () => {
  setWidth(false)
  const user = userEvent.setup()
  render(<Harness />)
  await user.click(screen.getByRole('button', { name: 'Open Bato' }))
  screen.getByRole('button', { name: 'Close details' }).focus()
  await user.keyboard('{Escape}')
  expect(screen.getByRole('button', { name: 'Open Bato' })).toHaveFocus()
})
