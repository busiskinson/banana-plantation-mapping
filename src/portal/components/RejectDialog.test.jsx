import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import RejectDialog from './RejectDialog.jsx'

test('confirm stays disabled until a real reason is typed', async () => {
  const onConfirm = vi.fn()
  render(<RejectDialog open datasetName="Survey A" onConfirm={onConfirm} onCancel={() => {}} />)
  const confirm = screen.getByRole('button', { name: 'Confirm rejection' })
  await userEvent.type(screen.getByLabelText('Reason for rejection'), '   ')
  expect(confirm).toBeDisabled()
  await userEvent.type(screen.getByLabelText('Reason for rejection'), 'Overlaps road')
  expect(confirm).toBeEnabled()
  await userEvent.click(confirm)
  expect(onConfirm).toHaveBeenCalledWith('Overlaps road')
})

test('Cancel and Escape close the dialog', async () => {
  const onCancel = vi.fn()
  render(<RejectDialog open datasetName="Survey A" onConfirm={() => {}} onCancel={onCancel} />)
  expect(screen.getByRole('dialog', { name: /reject “Survey A”/i })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  await userEvent.keyboard('{Escape}')
  expect(onCancel).toHaveBeenCalledTimes(2)
})

test('renders nothing when closed', () => {
  const { container } = render(<RejectDialog open={false} datasetName="x" onConfirm={() => {}} onCancel={() => {}} />)
  expect(container).toBeEmptyDOMElement()
})

test('reopening for another dataset starts with an empty reason', async () => {
  const { rerender } = render(<RejectDialog open datasetName="A" onConfirm={() => {}} onCancel={() => {}} />)
  await userEvent.type(screen.getByLabelText('Reason for rejection'), 'old reason')
  rerender(<RejectDialog open={false} datasetName="A" onConfirm={() => {}} onCancel={() => {}} />)
  rerender(<RejectDialog open datasetName="B" onConfirm={() => {}} onCancel={() => {}} />)
  expect(screen.getByLabelText('Reason for rejection')).toHaveValue('')
})
