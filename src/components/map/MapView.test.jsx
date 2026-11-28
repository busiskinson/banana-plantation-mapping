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

test('in measure mode clicks measure instead of selecting, and leaving removes the line', async () => {
  const onMeasure = vi.fn()
  const { container, onSelect, rerender } = renderMap({ measureMode: true, onMeasure })
  await waitFor(() => expect(container.querySelector('path.plantation-area')).not.toBeNull())
  act(() => {
    fireEvent.click(container.querySelector('path.plantation-area'))
  })
  act(() => {
    fireEvent.click(container.querySelector('.leaflet-container'))
  })
  expect(onSelect).not.toHaveBeenCalled()
  expect(onMeasure).toHaveBeenCalledTimes(2)
  expect(onMeasure.mock.calls[1][0]).toEqual({ a: expect.any(Array), b: expect.any(Array) })
  expect(container.querySelector('path.measure-line')).not.toBeNull()
  rerender(
    <MapView data={data} visibility={allOn} selection={null} onSelect={onSelect} flyTarget={null} measureMode={false} onMeasure={onMeasure} />,
  )
  expect(container.querySelector('path.measure-line')).toBeNull()
})

test('a normal click on empty map opens a point popup with coordinates', async () => {
  const { container } = renderMap()
  await waitFor(() => expect(container.querySelector('.barangay-label')).not.toBeNull())
  act(() => {
    fireEvent.click(container.querySelector('.leaflet-container'))
  })
  expect(container.querySelector('.map-popup')?.textContent).toMatch(/° N, .*° E/)
})

test('hovering a barangay highlights it and leaving restores it', async () => {
  const { container } = renderMap()
  await waitFor(() => expect(container.querySelector('path.barangay-area')).not.toBeNull())
  const path = container.querySelector('path.barangay-area')
  act(() => {
    fireEvent.mouseOver(path)
  })
  expect(path).toHaveAttribute('stroke', '#F5D76E')
  act(() => {
    fireEvent.mouseOut(path)
  })
  expect(path).toHaveAttribute('stroke', '#F5F5F5')
})

test('a clicked barangay keeps its hover edge while the pointer is still on it', async () => {
  const props = { data, visibility: allOn, selection: null, onSelect: vi.fn(), flyTarget: null, onReady: () => {}, onSatelliteStatus: () => {}, onMapError: () => {} }
  const { container, rerender } = render(<MapView {...props} />)
  await waitFor(() => expect(container.querySelector('path.barangay-area')).not.toBeNull())
  const path = container.querySelector('path.barangay-area')
  act(() => {
    fireEvent.mouseOver(path)
  })
  const id = data.barangays.features[0].properties.psgc_code
  rerender(<MapView {...props} selection={{ type: 'barangay', id }} />)
  expect(path).toHaveAttribute('stroke', '#F5D76E')
  expect(path).toHaveAttribute('fill-opacity', '0.16')
})

test('on touch-only screens a tap does not leave a hover edge behind', async () => {
  const original = window.matchMedia
  window.matchMedia = (q) => ({ matches: q.includes('hover: none'), media: q, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {} })
  try {
    const { container } = renderMap()
    await waitFor(() => expect(container.querySelector('path.barangay-area')).not.toBeNull())
    const path = container.querySelector('path.barangay-area')
    act(() => {
      fireEvent.mouseOver(path)
    })
    expect(path).toHaveAttribute('stroke', '#F5F5F5')
  } finally {
    window.matchMedia = original
  }
})
