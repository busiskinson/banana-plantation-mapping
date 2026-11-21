import { act, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { expect, test } from 'vitest'
import DrawDraftProvider from './DrawDraftProvider.jsx'
import { useDrawDraft } from './drawDraftContext.js'
import { AuthContext } from '../auth/AuthContext.js'
import { loadBoundaries, loadPlantations } from '../test/fixtures.js'

const { barangays } = loadBoundaries()
const geometry = loadPlantations().features[0].geometry

function Child() {
  const { draft, dispatch } = useDrawDraft()
  return (
    <div>
      <span data-testid="count">{draft.fields.length}</span>
      <button type="button" onClick={() => dispatch({ type: 'add', id: 'f1', geometry, barangays, today: '2026-11-21' })}>add</button>
    </div>
  )
}

function Page() {
  const [show, setShow] = useState(true)
  return (
    <DrawDraftProvider>
      <button type="button" onClick={() => setShow((s) => !s)}>toggle page</button>
      {show && <Child />}
    </DrawDraftProvider>
  )
}

test('the drawing survives leaving the page and coming back (provider stays mounted)', () => {
  render(<Page />)
  act(() => screen.getByRole('button', { name: 'add' }).click())
  expect(screen.getByTestId('count')).toHaveTextContent('1')
  act(() => screen.getByRole('button', { name: 'toggle page' }).click())
  act(() => screen.getByRole('button', { name: 'toggle page' }).click())
  expect(screen.getByTestId('count')).toHaveTextContent('1')
})

test('reloading with unsubmitted fields asks first; with none it does not', () => {
  render(<Page />)
  const fire = () => {
    const e = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(e)
    return e.defaultPrevented
  }
  expect(fire()).toBe(false)
  act(() => screen.getByRole('button', { name: 'add' }).click())
  expect(fire()).toBe(true)
})

test('signing out discards the drawing', () => {
  const auth = (status) => ({ status, user: null, profile: null, signIn: async () => ({}), signOut: async () => {} })
  const tree = (status) => (
    <AuthContext.Provider value={auth(status)}>
      <DrawDraftProvider>
        <Child />
      </DrawDraftProvider>
    </AuthContext.Provider>
  )
  const { rerender } = render(tree('signedIn'))
  act(() => screen.getByRole('button', { name: 'add' }).click())
  expect(screen.getByTestId('count')).toHaveTextContent('1')
  rerender(tree('signedOut'))
  expect(screen.getByTestId('count')).toHaveTextContent('0')
})
