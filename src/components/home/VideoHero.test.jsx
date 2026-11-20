import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import VideoHero from './VideoHero.jsx'

const CAPTION = 'Cinematic illustration — official boundaries on the map'

function mockReducedMotion(reduce) {
  window.matchMedia = vi.fn().mockImplementation((q) => ({
    matches: reduce && q.includes('prefers-reduced-motion'),
    media: q,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
}

function renderHero() {
  return render(
    <MemoryRouter>
      <VideoHero src="/media/hero.mp4" poster="/media/hero-poster.jpg" finalFrame="/media/hero-final.jpg" />
    </MemoryRouter>,
  )
}

let play
beforeEach(() => {
  mockReducedMotion(false)
  play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
})
afterEach(() => vi.restoreAllMocks())

const hero = () => screen.getByTestId('video-hero')

test('video is muted, inline, and has a poster', () => {
  const { container } = renderHero()
  const video = container.querySelector('video')
  expect(video.muted).toBe(true)
  expect(video).toHaveAttribute('playsinline')
  expect(video).toHaveAttribute('poster', '/media/hero-poster.jpg')
})

test('when autoplay is blocked, a Play button and the title are shown', async () => {
  play.mockRejectedValue(new DOMException('blocked', 'NotAllowedError'))
  renderHero()
  expect(await screen.findByRole('button', { name: 'Play background video' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 1, name: 'Banana Plantation Mapping' })).toBeInTheDocument()
  expect(hero()).toHaveAttribute('data-revealed', 'true')
})

test('when the video ends, both calls to action appear', async () => {
  const { container } = renderHero()
  expect(screen.queryByRole('link', { name: 'Explore the Map' })).toBeNull()
  await act(async () => fireEvent(container.querySelector('video'), new Event('ended')))
  expect(screen.getByRole('link', { name: 'Explore the Map' })).toHaveAttribute('href', '/map')
  expect(screen.getByRole('link', { name: 'Read the Research' })).toHaveAttribute('href', '/research')
})

test('a video load error falls back to the poster with the title shown', async () => {
  const { container } = renderHero()
  await act(async () => fireEvent(container.querySelector('video'), new Event('error')))
  expect(hero()).toHaveAttribute('data-revealed', 'true')
  expect(screen.getByRole('link', { name: 'Explore the Map' })).toBeInTheDocument()
})

test('with reduced motion the video does not autoplay and the title shows immediately', () => {
  mockReducedMotion(true)
  renderHero()
  expect(play).not.toHaveBeenCalled()
  expect(hero()).toHaveAttribute('data-revealed', 'true')
  expect(screen.getByRole('button', { name: 'Play background video' })).toBeInTheDocument()
})

test('shows the cinematic illustration caption', () => {
  renderHero()
  expect(screen.getByText(CAPTION)).toBeInTheDocument()
})

test('skip intro reveals the title and actions during playback', async () => {
  renderHero()
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Skip intro' })))
  expect(screen.getByRole('link', { name: 'Explore the Map' })).toBeInTheDocument()
})
