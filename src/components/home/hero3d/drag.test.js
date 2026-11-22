import { expect, test, vi } from 'vitest'
import { attachDrag } from './drag.js'

const ev = (type, x, extra = {}) => Object.assign(new Event(type), { clientX: x, isPrimary: true, ...extra })

test('a horizontal drag reports the movement and ends on pointerup', () => {
  const target = document.createElement('div')
  const onDelta = vi.fn()
  const d = attachDrag(target, window, onDelta)
  target.dispatchEvent(ev('pointerdown', 100))
  window.dispatchEvent(ev('pointermove', 130))
  expect(onDelta).toHaveBeenCalledWith(30)
  expect(d.dragging()).toBe(true)
  window.dispatchEvent(ev('pointerup', 130))
  expect(d.dragging()).toBe(false)
  d.detach()
})

test('a vertical swipe that the browser turns into scrolling (pointercancel) ends the drag', () => {
  const target = document.createElement('div')
  const d = attachDrag(target, window, () => {})
  target.dispatchEvent(ev('pointerdown', 100))
  window.dispatchEvent(ev('pointercancel', 100))
  expect(d.dragging()).toBe(false)
  d.detach()
})

test('a second finger (non-primary pointer) is ignored', () => {
  const target = document.createElement('div')
  const d = attachDrag(target, window, () => {})
  target.dispatchEvent(ev('pointerdown', 100, { isPrimary: false }))
  expect(d.dragging()).toBe(false)
  d.detach()
})
