import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import LoadingBlock from './LoadingBlock.jsx'

test('announces Loading… and shows skeleton lines', () => {
  const { container } = render(<LoadingBlock rows={4} />)
  expect(screen.getByRole('status')).toHaveTextContent('Loading…')
  expect(container.querySelectorAll('.skeleton')).toHaveLength(4)
  expect(container.querySelector('.loading-block--lines')).not.toBeNull()
})

test('the cards variant shows card-shaped placeholders', () => {
  const { container } = render(<LoadingBlock rows={3} variant="cards" />)
  expect(container.querySelector('.loading-block--cards')).not.toBeNull()
  expect(container.querySelectorAll('.skeleton')).toHaveLength(3)
})
