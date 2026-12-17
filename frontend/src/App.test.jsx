import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from './App.jsx'

const timeline = {
  repo: 'sample/project',
  decisions: [{
    id: '2026-12-15-select-db', date: '2026-12-15', title: 'Select DB',
    what: 'Use SQLite', why: 'Shared transactions', raw: '**What:** Use SQLite',
  }],
  pull_requests: [{
    number: 28, state: 'open', title: 'First tables', created_at: '2026-12-16T00:00:00Z',
    url: 'https://github.com/sample/project/pull/28',
  }],
  warnings: ['DECISIONS.md line 9: invalid date'],
}

beforeEach(() => {
  vi.stubEnv('VITE_USE_MOCK_API', 'false')
  vi.stubGlobal('fetch', vi.fn())
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.useRealTimers()
})

it('shows the configured repository, original sources and warnings across a failed refresh', async () => {
  fetch.mockResolvedValueOnce(Response.json(timeline))
  render(<App />)
  expect(await screen.findByText(timeline.warnings[0])).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /sample\/project/ })).toHaveAttribute(
    'href', 'https://github.com/sample/project',
  )
  expect(screen.getByRole('button', { name: /PR #28/ })).toHaveTextContent('未合併')
  expect(screen.getByRole('link', { name: /GitHub/ })).toHaveAttribute('href', timeline.pull_requests[0].url)
  fireEvent.click(screen.getByRole('button', { name: /Select DB/ }))
  expect(screen.getByText(/Shared transactions/)).toBeInTheDocument()
  expect(screen.getByText(timeline.decisions[0].raw)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /DECISIONS.md/ })).toHaveAttribute(
    'href', 'https://github.com/sample/project/blob/HEAD/DECISIONS.md',
  )

  fetch.mockResolvedValueOnce(Response.json({ detail: 'GitHub rate limit reached' }, { status: 503 }))
  fireEvent.click(screen.getByRole('button', { name: '重新載入' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('GitHub rate limit reached')
  expect(screen.getByRole('button', { name: /Select DB/ })).toHaveAttribute('aria-pressed', 'true')
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(['/api/timeline', '/api/timeline?refresh=1'])
})

it('lets a slow import finish and uses the cache on each poll (F1, F10)', async () => {
  vi.useFakeTimers()
  let finish
  fetch.mockReturnValueOnce(new Promise(resolve => { finish = resolve }))
  render(<App />)
  await act(() => vi.advanceTimersByTimeAsync(5000))
  expect(fetch).toHaveBeenCalledOnce()
  await act(async () => finish(Response.json(timeline)))
  fetch.mockResolvedValueOnce(Response.json({ ...timeline, warnings: [] }))
  await act(() => vi.advanceTimersByTimeAsync(5000))
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(['/api/timeline', '/api/timeline'])
  expect(screen.queryByText(timeline.warnings[0])).not.toBeInTheDocument()
})
