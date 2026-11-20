import { render, screen } from '@testing-library/react'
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
