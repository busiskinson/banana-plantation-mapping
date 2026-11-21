import { act, fireEvent, render, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { expect, test, vi } from 'vitest'
import MapView from './MapView.jsx'
import { loadBoundaries, loadPlantations } from '../../test/fixtures.js'

const data = { ...loadBoundaries(), plantations: loadPlantations() }
const allOn = { plantations: true, municipality: true, barangays: true, labels: true, satellite: true }

function renderMap(props = {}) {
  const onSelect = vi.fn()
  const utils = render(
    <MapView
      data={data}
      visibility={allOn}
      selection={null}
      onSelect={onSelect}
      flyTarget={null}
      onReady={() => {}}
      onSatelliteStatus={() => {}}
      onMapError={() => {}}
      {...props}
    />,
  )
  return { ...utils, onSelect }
}

test('StrictMode double-mount leaves exactly one Leaflet map in the page', () => {
  const { container } = render(
    <StrictMode>
      <MapView data={null} visibility={allOn} selection={null} onSelect={() => {}} flyTarget={null} />
    </StrictMode>,
  )
  expect(container.querySelectorAll('.leaflet-container')).toHaveLength(1)
})

test('every barangay gets a name label', async () => {
  const { container } = renderMap()
  await waitFor(() => expect(container.querySelectorAll('.barangay-label')).toHaveLength(19))
})

test('clicking a plantation selects it, not the barangay underneath', async () => {
  const { container, onSelect } = renderMap()
  await waitFor(() => expect(container.querySelector('path.plantation-area')).not.toBeNull())
  act(() => {
    fireEvent.click(container.querySelector('path.plantation-area'))
  })
  expect(onSelect).toHaveBeenCalledTimes(1)
  expect(onSelect.mock.calls[0][0]).toMatchObject({ type: 'plantation' })
})

test('clicking a barangay selects it by PSGC code', async () => {
  const { container, onSelect } = renderMap()
  await waitFor(() => expect(container.querySelector('path.barangay-area')).not.toBeNull())
  act(() => {
    fireEvent.click(container.querySelector('path.barangay-area'))
  })
  expect(onSelect).toHaveBeenCalledTimes(1)
  expect(onSelect.mock.calls[0][0]).toMatchObject({ type: 'barangay', id: expect.stringMatching(/^PH07/) })
})

test('clicking empty map clears the selection', async () => {
  const { container, onSelect } = renderMap()
  await waitFor(() => expect(container.querySelector('.barangay-label')).not.toBeNull())
  act(() => {
    fireEvent.click(container.querySelector('.leaflet-container'))
  })
  expect(onSelect).toHaveBeenCalledWith(null)
})

test('turning labels off hides every barangay label', async () => {
  const { container, rerender } = renderMap()
  await waitFor(() => expect(container.querySelectorAll('.barangay-label')).toHaveLength(19))
  rerender(
    <MapView data={data} visibility={{ ...allOn, labels: false }} selection={null} onSelect={() => {}} flyTarget={null} />,
  )
  expect(container.querySelectorAll('.barangay-label')).toHaveLength(0)
})
