import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'

const svc = vi.hoisted(() => ({ calls: [], value: false }))
vi.mock('../../../services/portal-service.js', () => ({
  getSetting: async () => svc.value,
  setShowDemoData: async (v) => {
    svc.calls.push(v)
    svc.value = v
  },
}))

const { default: SettingsPage } = await import('./SettingsPage.jsx')

test('the demo-data switch shows the current state and saves changes', async () => {
  render(<SettingsPage />)
  const toggle = await screen.findByRole('switch', { name: 'Show demonstration data on the public map' })
  expect(toggle).toHaveAttribute('aria-checked', 'false')
  await userEvent.click(toggle)
  expect(svc.calls).toEqual([true])
  expect(await screen.findByText('Demonstration data is visible on the public map (labelled).')).toBeInTheDocument()
})
