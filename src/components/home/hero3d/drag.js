/**
 * Horizontal drag-to-rotate. Ends on pointerup AND pointercancel (on phones a vertical swipe
 * becomes page scrolling and the browser cancels the pointer), and ignores extra fingers.
 * @param {EventTarget} target where a drag starts (the canvas)
 * @param {EventTarget} win where moves/ends are heard (window)
 * @param {(dx: number) => void} onDelta horizontal movement in px since the last move
 */
export function attachDrag(target, win, onDelta) {
  let lastX = null
  const down = (e) => {
    if (e.isPrimary === false) return
    lastX = e.clientX
  }
  const move = (e) => {
    if (lastX === null || e.isPrimary === false) return
    onDelta(e.clientX - lastX)
    lastX = e.clientX
  }
  const end = () => (lastX = null)
  target.addEventListener('pointerdown', down)
  win.addEventListener('pointermove', move)
  for (const t of ['pointerup', 'pointercancel']) win.addEventListener(t, end)
  target.addEventListener('lostpointercapture', end)
  return {
    dragging: () => lastX !== null,
    detach() {
      target.removeEventListener('pointerdown', down)
      win.removeEventListener('pointermove', move)
      for (const t of ['pointerup', 'pointercancel']) win.removeEventListener(t, end)
      target.removeEventListener('lostpointercapture', end)
    },
  }
}
