import { render } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import Hero3D from './Hero3D.jsx'
import { loadBoundaries, loadPlantations } from '../../../test/fixtures.js'

afterEach(() => vi.restoreAllMocks())

test('a browser without WebGL reports it (so the page shows the still image) and nothing crashes', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  const onUnsupported = vi.fn()
  const { unmount } = render(
    <Hero3D boundaries={loadBoundaries()} plantations={loadPlantations()} paused={false} reducedMotion={false} onUnsupported={onUnsupported} />,
  )
  expect(onUnsupported).toHaveBeenCalledTimes(1)
  expect(() => unmount()).not.toThrow()
})
