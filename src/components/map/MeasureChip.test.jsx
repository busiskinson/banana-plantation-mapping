import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import MeasureChip from './MeasureChip.jsx'

test('guides the user through the two clicks, then shows the distance', () => {
  const { rerender } = render(<MeasureChip state={{}} onExit={() => {}} />)
  expect(screen.getByText('Click a point to start')).toBeInTheDocument()
  rerender(<MeasureChip state={{ a: [124.4, 9.7] }} onExit={() => {}} />)
  expect(screen.getByText('Click a second point')).toBeInTheDocument()
  rerender(<MeasureChip state={{ a: [124.4, 9.7], b: [124.5, 9.7] }} onExit={() => {}} />)
  expect(screen.getByText(/^Distance: 10\.9\d km$/)).toBeInTheDocument()
})

test('Exit leaves measuring', () => {
  const onExit = vi.fn()
  render(<MeasureChip state={{}} onExit={onExit} />)
  fireEvent.click(screen.getByRole('button', { name: 'Exit' }))
  expect(onExit).toHaveBeenCalled()
})
