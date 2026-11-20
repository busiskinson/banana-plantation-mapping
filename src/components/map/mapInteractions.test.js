import { resolveClick } from './mapInteractions.js'

const plantation = { properties: { id: 'p1', plantation_code: 'DEMO-003' } }
const barangay = { properties: { name: 'Bato', psgc_code: 'PH0701223002' } }

test('a plantation hit wins over the barangay underneath', () => {
  expect(resolveClick([plantation], [barangay])).toEqual({ type: 'plantation', id: 'p1' })
})

test('an empty barangay area selects the barangay', () => {
  expect(resolveClick([], [barangay])).toEqual({ type: 'barangay', id: 'PH0701223002' })
})

test('clicking outside everything clears the selection', () => {
  expect(resolveClick([], [])).toBeNull()
})
