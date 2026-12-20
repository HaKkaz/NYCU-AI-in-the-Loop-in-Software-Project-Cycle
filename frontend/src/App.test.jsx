import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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
  window.localStorage.clear()
  vi.stubEnv('VITE_USE_MOCK_API', 'false')
  vi.stubGlobal('fetch', vi.fn())
})

afterEach(() => {
  window.localStorage.clear()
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
  fireEvent.click(screen.getByRole('button', { name: /PR #28/ }))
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

it('opens the detail panel for a clicked card and closes it with the button or Esc', async () => {
  fetch.mockResolvedValueOnce(Response.json(timeline))
  const { container } = render(<App />)
  const card = await screen.findByRole('button', { name: /Select DB/ })
  const grid = container.querySelector('.workspace__grid')

  // Nothing is selected on load, so the board has the full width.
  expect(screen.queryByRole('complementary', { name: '詳細資料' })).not.toBeInTheDocument()
  expect(grid).not.toHaveClass('workspace__grid--detail-open')
  expect(card).toHaveAttribute('aria-pressed', 'false')

  fireEvent.click(card)
  expect(screen.getByRole('complementary', { name: '詳細資料' })).toHaveTextContent('Shared transactions')
  expect(screen.getByRole('heading', { name: '關聯狀態' })).toBeInTheDocument()
  expect(grid).toHaveClass('workspace__grid--detail-open')

  fireEvent.click(screen.getByRole('button', { name: '關閉詳細資料' }))
  expect(screen.queryByRole('complementary', { name: '詳細資料' })).not.toBeInTheDocument()
  expect(grid).not.toHaveClass('workspace__grid--detail-open')
  expect(card).toHaveAttribute('aria-pressed', 'false')
  expect(card).toHaveFocus()

  fireEvent.click(card)
  fireEvent.keyDown(card, { key: 'Escape' })
  expect(screen.queryByRole('complementary', { name: '詳細資料' })).not.toBeInTheDocument()
})

it('keeps the detail panel open when Esc is pressed in a text field, and closes it when the card is filtered out', async () => {
  fetch.mockResolvedValueOnce(Response.json(timeline))
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: /Select DB/ }))
  const search = screen.getByRole('searchbox')

  fireEvent.keyDown(search, { key: 'Escape' })
  expect(screen.getByRole('complementary', { name: '詳細資料' })).toBeInTheDocument()

  fireEvent.change(search, { target: { value: 'First tables' } })
  expect(screen.queryByRole('complementary', { name: '詳細資料' })).not.toBeInTheDocument()
  fireEvent.change(search, { target: { value: '' } })
  expect(screen.queryByRole('complementary', { name: '詳細資料' })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: /Select DB/ })).toHaveAttribute('aria-pressed', 'false')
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

it('creates a link by keyboard to a PR hidden by the board filter', async () => {
  const user = userEvent.setup()
  const source = {
    ...timeline,
    pull_requests: [timeline.pull_requests[0], {
      ...timeline.pull_requests[0], number: 280, title: 'Another PR',
    }],
  }
  const link = {
    id: 9, decision_id: timeline.decisions[0].id, pr_number: 28,
    status: 'pending', created_by: 'Alice', events: [],
  }
  window.localStorage.setItem('project-trace.actor', 'Alice')
  fetch.mockResolvedValueOnce(Response.json(source))
  render(<App />)

  await user.type(screen.getByRole('searchbox', { name: '搜尋時間軸' }), 'Select DB')
  await user.click(await screen.findByRole('button', { name: /Select DB/ }))
  await user.click(screen.getByRole('button', { name: '搜尋並連結PR' }))
  const search = screen.getByRole('searchbox', { name: '搜尋要連結的PR' })
  expect(search).toHaveFocus()
  await user.keyboard('#28')
  const results = within(screen.getByRole('list', { name: '可連結的PR' }))
  expect(results.getAllByRole('button')).toHaveLength(1)
  expect(results.getByRole('button')).toHaveTextContent('#28 First tables')
  await user.tab()
  await user.keyboard('{Enter}')
  const dialog = within(screen.getByRole('dialog', { name: '建立關聯' }))
  expect(dialog.getByText('Select DB')).toBeInTheDocument()
  expect(fetch).toHaveBeenCalledTimes(1)

  fetch.mockResolvedValueOnce(Response.json(link, { status: 201 }))
  fetch.mockResolvedValueOnce(Response.json({ ...source, links: [link] }))
  await user.keyboard('migration{Enter}')
  expect(fetch.mock.calls[1][0]).toBe('/api/links')
  expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({
    decision_id: timeline.decisions[0].id, pr_number: 28, actor: 'Alice', comment: 'migration',
  })
  expect(await screen.findByText('已建立關聯，等待另一位成員確認。')).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByRole('searchbox', { name: '搜尋時間軸' })).toHaveValue('Select DB')
  expect(within(screen.getByRole('region', { name: '關聯狀態' })).getByText('待確認')).toBeInTheDocument()
})

it('finds decisions by rationale from a PR and omits active pairs', async () => {
  const user = userEvent.setup()
  window.localStorage.setItem('project-trace.actor', 'Alice')
  fetch.mockResolvedValueOnce(Response.json({
    ...timeline,
    decisions: [...timeline.decisions, {
      id: '2026-12-18-db-backup', date: '2026-12-18', title: 'Back up DB',
      what: 'Schedule backups', why: 'Shared transactions need recovery',
    }],
    links: [{
      id: 9, decision_id: timeline.decisions[0].id, pr_number: 28,
      status: 'confirmed', created_by: 'Bob', events: [],
    }],
  }))
  render(<App />)
  await user.click(await screen.findByRole('button', { name: 'PR', exact: true }))
  await user.click(screen.getByRole('button', { name: /First tables/ }))
  await user.click(screen.getByRole('button', { name: '搜尋並連結決策' }))
  await user.type(screen.getByRole('searchbox', { name: '搜尋要連結的決策' }), 'shared transactions')
  const results = within(screen.getByRole('list', { name: '可連結的決策' }))
  expect(results.getAllByRole('button')).toHaveLength(1)
  await user.click(results.getByRole('button', { name: /Back up DB/ }))
  expect(within(screen.getByRole('dialog')).getByText('PR #28')).toBeInTheDocument()
  await user.keyboard('{Escape}')
  expect(screen.getByRole('searchbox', { name: '搜尋要連結的決策' })).toHaveValue('shared transactions')
  await user.keyboard('{Escape}')
  expect(screen.getByRole('button', { name: '搜尋並連結決策' })).toHaveFocus()
  expect(fetch).toHaveBeenCalledTimes(1)

  // Esc closes one layer at a time. From a result, which is not a text field, it
  // closes the picker, returns focus to its button and leaves the detail panel open.
  await user.click(screen.getByRole('button', { name: '搜尋並連結決策' }))
  within(screen.getByRole('list', { name: '可連結的決策' })).getByRole('button').focus()
  await user.keyboard('{Escape}')
  expect(screen.queryByRole('list', { name: '可連結的決策' })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: '搜尋並連結決策' })).toHaveFocus()
  expect(screen.getByRole('complementary', { name: '詳細資料' })).toBeInTheDocument()

  // From the picker's own button, Esc closes the open picker before the panel.
  await user.keyboard('{Enter}')
  screen.getByRole('button', { name: '關閉關聯選擇器' }).focus()
  await user.keyboard('{Escape}')
  expect(screen.queryByRole('list', { name: '可連結的決策' })).not.toBeInTheDocument()
  expect(screen.getByRole('complementary', { name: '詳細資料' })).toBeInTheDocument()
  await user.keyboard('{Escape}')
  expect(screen.queryByRole('complementary', { name: '詳細資料' })).not.toBeInTheDocument()
})

it('preserves the comment and blocks creation if another teammate links the pair during refresh', async () => {
  const user = userEvent.setup()
  window.localStorage.setItem('project-trace.actor', 'Alice')
  fetch.mockResolvedValueOnce(Response.json(timeline))
  render(<App />)
  await user.click(await screen.findByRole('button', { name: /First tables/ }))
  await user.click(screen.getByRole('button', { name: '搜尋並連結決策' }))
  await user.click(within(screen.getByRole('list', { name: '可連結的決策' })).getByRole('button'))
  const comment = screen.getByLabelText('備註（選填）')
  await user.type(comment, 'draft comment')

  fetch.mockResolvedValueOnce(Response.json({ ...timeline, links: [{
    id: 9, decision_id: timeline.decisions[0].id, pr_number: 28,
    status: 'pending', created_by: 'Bob', events: [],
  }] }))
  await user.click(screen.getByRole('button', { name: '重新載入' }))
  const dialog = within(screen.getByRole('dialog'))
  expect(await dialog.findByRole('status')).toHaveTextContent('已經有關聯')
  expect(dialog.getByLabelText('備註（選填）')).toHaveValue('draft comment')
  expect(dialog.getByRole('button', { name: '建立關聯' })).toBeDisabled()
  expect(fetch).toHaveBeenCalledTimes(2)
})

it.each([28, 29])('refreshes a completed request without closing the new picker for PR #%i', async (nextNumber) => {
  const user = userEvent.setup()
  const source = {
    ...timeline,
    pull_requests: [timeline.pull_requests[0], {
      ...timeline.pull_requests[0], number: 29, title: 'Next tables',
    }],
  }
  const firstLink = {
    id: 9, decision_id: timeline.decisions[0].id, pr_number: 28,
    status: 'pending', created_by: 'Alice', events: [],
  }
  window.localStorage.setItem('project-trace.actor', 'Alice')
  fetch.mockResolvedValueOnce(Response.json(source))
  render(<App />)

  await user.click(await screen.findByRole('button', { name: '決策', exact: true }))
  await user.click(screen.getByRole('button', { name: /Select DB/ }))
  await user.click(screen.getByRole('button', { name: '搜尋並連結PR' }))
  const selectTarget = (number) => user.click(within(screen.getByRole('list', { name: '可連結的PR' }))
    .getByRole('button', { name: new RegExp(`#${number} `) }))
  await selectTarget(28)

  let finishFirstRequest
  fetch.mockReturnValueOnce(new Promise(resolve => { finishFirstRequest = resolve }))
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: '建立關聯' }))
  expect(screen.getByRole('button', { name: '建立中…' })).toBeDisabled()
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: '取消' }))
  await selectTarget(nextNumber)
  await user.type(screen.getByLabelText('備註（選填）'), 'Keep this new draft')

  fetch.mockResolvedValueOnce(Response.json({ ...source, links: [firstLink] }))
  await act(async () => finishFirstRequest(Response.json(firstLink, { status: 201 })))

  const nextDialog = within(screen.getByRole('dialog'))
  expect(nextDialog.getByText(`PR #${nextNumber}`)).toBeInTheDocument()
  expect(nextDialog.getByLabelText('備註（選填）')).toHaveValue('Keep this new draft')
  if (nextNumber === 28) {
    expect(nextDialog.getByRole('status')).toHaveTextContent('已經有關聯')
    expect(nextDialog.getByRole('button', { name: '建立關聯' })).toBeDisabled()
  } else {
    expect(nextDialog.getByRole('button', { name: '建立關聯' })).toBeEnabled()
  }
  expect(within(screen.getByRole('region', { name: '關聯狀態' })).getByText('待確認')).toBeInTheDocument()
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(['/api/timeline', '/api/links', '/api/timeline'])
})

it('asks for a name before opening the picker', async () => {
  const user = userEvent.setup()
  fetch.mockResolvedValueOnce(Response.json(timeline))
  render(<App />)
  await user.click(await screen.findByRole('button', { name: /First tables/ }))
  await user.click(screen.getByRole('button', { name: '搜尋並連結決策' }))
  expect(screen.getByLabelText('你的名字')).toHaveFocus()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
