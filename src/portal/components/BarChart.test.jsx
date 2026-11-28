import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import BarChart from './BarChart.jsx'

const data = [
  { label: 'Cansiwang', value: 24.91 },
  { label: 'Tabunok', value: 16.43 },
]

test('the chart sits in a scroll box and keeps its accessible summary', () => {
  const { container } = render(<BarChart data={data} unit="ha" title="Area by barangay" />)
  expect(container.querySelector('.bar-chart__scroll > svg.bar-chart')).not.toBeNull()
  expect(screen.getByRole('img', { name: /Area by barangay: Cansiwang 24.91 ha, Tabunok 16.43 ha/ })).toBeInTheDocument()
})
