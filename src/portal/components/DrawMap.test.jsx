import { act, fireEvent, render } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import DrawMap from './DrawMap.jsx'
import { loadBoundaries, loadPlantations } from '../../test/fixtures.js'

const boundaries = loadBoundaries()
const [a, b] = loadPlantations().features
const fields = [
  { id: 'f1', geometry: a.geometry, hasError: false },
  { id: 'f2', geometry: b.geometry, hasError: true },
]
const noop = () => {}
const base = { boundaries, fields: [], selectedId: null, drawing: false, undoSignal: 0, finishSignal: 0, onCreate: noop, onEdit: noop, onSelect: noop, onDraftArea: noop }

const clickAt = (el, x, y) => {
  const o = { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 }
  fireEvent.mouseDown(el, o)
  fireEvent.mouseUp(el, o)
  fireEvent.click(el, o)
}

test('shows one Leaflet map and never shows the Geoman toolbar', () => {
  const { container } = render(<DrawMap {...base} />)
  expect(container.querySelectorAll('.leaflet-container')).toHaveLength(1)
  expect(container.querySelector('.leaflet-pm-toolbar')).toBeNull()
})

test('draws every field; fields with problems are outlined red', () => {
  const { container } = render(<DrawMap {...base} fields={fields} />)
  const paths = [...container.querySelectorAll('path.drawn-field')]
  expect(paths).toHaveLength(2)
  expect(paths.map((p) => p.getAttribute('stroke'))).toEqual(['#f2f1ec', '#e5654f'])
})

test('clicking a field selects it, and the selected field is gold', () => {
  const onSelect = vi.fn()
  const { container, rerender } = render(<DrawMap {...base} fields={fields} onSelect={onSelect} />)
  act(() => clickAt(container.querySelector('path.drawn-field'), 10, 10))
  expect(onSelect).toHaveBeenCalledWith('f1')
  rerender(<DrawMap {...base} fields={fields} selectedId="f1" onSelect={onSelect} />)
  expect(container.querySelector('path.drawn-field').getAttribute('stroke')).toBe('#C9A227')
})

test('in drawing mode, clicked corners + Finish create one polygon and report the area while drawing', () => {
  const onCreate = vi.fn()
  const onDraftArea = vi.fn()
  const props = { ...base, drawing: true, onCreate, onDraftArea }
  const { container, rerender } = render(<DrawMap {...props} />)
  const map = container.querySelector('.leaflet-container')
  act(() => {
    clickAt(map, 100, 100)
    clickAt(map, 200, 100)
    clickAt(map, 200, 200)
  })
  expect(onDraftArea).toHaveBeenLastCalledWith(expect.any(Number))
  expect(onDraftArea.mock.lastCall[0]).toBeGreaterThan(0)
  act(() => rerender(<DrawMap {...props} finishSignal={1} />))
  expect(onCreate).toHaveBeenCalledTimes(1)
  const geom = onCreate.mock.calls[0][0]
  expect(geom.type).toBe('Polygon')
  expect(geom.coordinates[0]).toHaveLength(4) // 3 corners + closing point
})

test('Undo point removes the last corner while drawing', () => {
  const onCreate = vi.fn()
  const props = { ...base, drawing: true, onCreate }
  const { container, rerender } = render(<DrawMap {...props} />)
  const map = container.querySelector('.leaflet-container')
  act(() => {
    clickAt(map, 100, 100)
    clickAt(map, 200, 100)
    clickAt(map, 200, 200)
    clickAt(map, 150, 250)
  })
  act(() => rerender(<DrawMap {...props} undoSignal={1} />))
  act(() => rerender(<DrawMap {...props} undoSignal={1} finishSignal={1} />))
  expect(onCreate.mock.calls[0][0].coordinates[0]).toHaveLength(4)
})
