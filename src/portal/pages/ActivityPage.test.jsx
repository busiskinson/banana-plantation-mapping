import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'

const svc = vi.hoisted(() => ({ calls: [], pageSize: 50 }))
const row = (i, over = {}) => ({
  id: i, created_at: '2026-11-20T03:00:00Z', action: 'dataset.created', entity_type: 'dataset', entity_id: 'd1',
  details: { name: 'GPS survey', features: 3 }, actor_name: 'Ana', ...over,
})
vi.mock('../../services/portal-service.js', () => ({
  getActivity: async (opts) => {
    svc.calls.push(opts)
    if (opts.offset >= 50) return [row(99, { action: 'user.created', details: { role: 'agriculturist' }, actor_name: 'Admin' })]
    return [
      row(1),
      row(2, { action: 'dataset.approved', details: { self_review: true, reason: null }, actor_name: 'Ana' }),
      row(3, { action: 'dataset.rejected', details: { self_review: false, reason: 'Overlaps road' }, actor_name: 'Ben' }),
      ...Array.from({ length: 47 }, (_, k) => row(10 + k)),
    ]
  },
}))

const { default: ActivityPage } = await import('./ActivityPage.jsx')

beforeEach(() => {
  svc.calls = []
})

test('activity reads as plain sentences', async () => {
  render(<ActivityPage />)
  expect((await screen.findAllByText('Ana uploaded “GPS survey” (3 features)'))[0]).toBeInTheDocument()
  expect(screen.getByText('Ana approved a dataset (self-approved)')).toBeInTheDocument()
  expect(screen.getByText('Ben rejected a dataset: “Overlaps road”')).toBeInTheDocument()
})

test('filtering by action refetches from the first page', async () => {
  render(<ActivityPage />)
  await screen.findAllByText(/uploaded/)
  await userEvent.selectOptions(screen.getByLabelText('Show'), 'dataset.rejected')
  expect(svc.calls.at(-1)).toEqual({ limit: 50, offset: 0, action: 'dataset.rejected' })
})

test('Older loads the next 50 entries; Older is disabled on a short page', async () => {
  render(<ActivityPage />)
  await screen.findAllByText(/uploaded/)
  await userEvent.click(screen.getByRole('button', { name: 'Older' }))
  expect(svc.calls.at(-1)).toEqual({ limit: 50, offset: 50, action: null })
  expect(await screen.findByText('Admin created an account (Municipal Agriculturist)')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Older' })).toBeDisabled()
})
