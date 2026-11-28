import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import MapLoading from './MapLoading.jsx'

test('while loading: a status message, a spinner and panel placeholders', () => {
  const { container } = render(<MapLoading />)
  expect(screen.getByRole('status')).toHaveTextContent('Loading map data…')
  expect(container.querySelector('.spinner')).not.toBeNull()
  expect(container.querySelectorAll('.skeleton')).toHaveLength(3)
})

test('on error: an alert styled as an error notice, no placeholders', () => {
  const { container } = render(<MapLoading error="The map could not be loaded." />)
  const alert = screen.getByRole('alert')
  expect(alert).toHaveTextContent('The map could not be loaded.')
  expect(container.querySelector('.notice--error')).not.toBeNull()
  // The neutral loading-card style must not override the red error notice.
  expect(container.querySelector('.notice--error.map-loading__card')).toBeNull()
  expect(container.querySelectorAll('.skeleton')).toHaveLength(0)
})
