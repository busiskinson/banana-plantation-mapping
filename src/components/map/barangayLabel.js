import { areaCountText } from './varieties.js'

/** Map label for a barangay: its name, plus "N plantation areas" when it has any. */
export function createBarangayLabel(name, count) {
  const el = document.createElement('div')
  el.className = 'barangay-label'
  const nameEl = document.createElement('span')
  nameEl.className = 'barangay-label__name'
  nameEl.textContent = name
  el.append(nameEl)
  const text = areaCountText(count)
  if (text) {
    const countEl = document.createElement('span')
    countEl.className = 'barangay-label__count'
    countEl.textContent = text
    el.append(countEl)
  }
  return el
}
