import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'

const svc = vi.hoisted(() => ({ create: null, args: null }))
vi.mock('../../services/admin-service.js', () => ({
  createUser: async (args) => {
    svc.args = args
    return svc.create(args)
  },
}))

const { default: CreateUserDialog } = await import('./CreateUserDialog.jsx')

beforeEach(() => {
  svc.create = async () => 'new-1'
  svc.args = null
})

async function fill({ name = 'Ana Cruz', email = 'ana@x.test', password = 'temp-pass-1' } = {}) {
  if (name) await userEvent.type(screen.getByLabelText('Full name'), name)
  if (email) await userEvent.type(screen.getByLabelText('Email'), email)
  if (password) await userEvent.type(screen.getByLabelText('Temporary password'), password)
}

test('checks the form before calling the server', async () => {
  render(<CreateUserDialog open onClose={() => {}} onCreated={() => {}} />)
  await fill({ name: '', password: 'short' })
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
  expect(screen.getByText('Full name is required.')).toBeInTheDocument()
  expect(svc.args).toBeNull()
})

test('creates the account and explains the temporary password', async () => {
  const onCreated = vi.fn()
  render(<CreateUserDialog open onClose={() => {}} onCreated={onCreated} />)
  await fill()
  await userEvent.selectOptions(screen.getByLabelText('Role'), 'agriculturist')
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
  expect(
    await screen.findByText('Account created. Give ana@x.test the temporary password; they must change it at first sign-in.'),
  ).toBeInTheDocument()
  expect(svc.args).toEqual({ fullName: 'Ana Cruz', email: 'ana@x.test', role: 'agriculturist', password: 'temp-pass-1' })
  expect(onCreated).toHaveBeenCalled()
})

test('shows the server message, e.g. a duplicate email', async () => {
  svc.create = async () => {
    throw new Error('An account with this email already exists.')
  }
  render(<CreateUserDialog open onClose={() => {}} onCreated={() => {}} />)
  await fill()
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('An account with this email already exists.')
})

test('Generate fills a 12-character temporary password', async () => {
  render(<CreateUserDialog open onClose={() => {}} onCreated={() => {}} />)
  await userEvent.click(screen.getByRole('button', { name: 'Generate' }))
  expect(screen.getByLabelText('Temporary password').value).toHaveLength(12)
})
