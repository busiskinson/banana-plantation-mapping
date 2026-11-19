import { render, screen } from '@testing-library/react'
import DemoDataBadge from './DemoDataBadge.jsx'

test('inline badge announces demonstration data', () => {
  render(<DemoDataBadge />)
  const badge = screen.getByRole('status')
  expect(badge).toHaveTextContent('Demonstration data')
})

test('banner variant explains polygons are not actual plantations', () => {
  render(<DemoDataBadge variant="banner" />)
  expect(screen.getByRole('status')).toHaveTextContent(
    'Sample polygons for demonstration only — not actual plantation locations.',
  )
})
