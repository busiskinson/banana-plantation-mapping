// CSV export helpers (RFC 4180: comma separated, CRLF line endings, quotes doubled).

function cell(value) {
  if (value === null || value === undefined) return ''
  const s = String(value)
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/**
 * @param {object[]} rows
 * @param {{ key: string, label: string }[]} columns
 * @returns {string}
 */
export function toCSV(rows, columns) {
  const lines = [columns.map((c) => cell(c.label)).join(',')]
  for (const row of rows) lines.push(columns.map((c) => cell(row[c.key])).join(','))
  return lines.join('\r\n') + '\r\n'
}

/** Triggers a browser download of the CSV text. (A BOM helps Excel read accents correctly.) */
export function downloadCSV(filename, csv) {
  const blob = new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
