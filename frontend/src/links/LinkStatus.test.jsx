import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import LinkStatus from './LinkStatus.jsx'

function respond(status, body) {
  fetch.mockResolvedValueOnce({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  })
}

function buildEvents(status = 'pending') {
  const decision = {
    id: '2026-11-29-database-uses-sqlite',
    type: 'decision',
    title: 'Database uses SQLite',
    linkedPullRequests: [
      {
        id: '1',
        decisionId: '2026-11-29-database-uses-sqlite',
        prNumber: 15,
        title: 'Add versioned SQLite migrations',
        url: 'https://example.test/15',
        status,
        createdBy: 'iris2617',
        events: [
          { id: 1, actor: 'iris2617', action: 'create', comment: '實作 links 資料表', at: '2026-11-29T05:45:00Z' },
        ],
      },
    ],
  }
  const pullRequest = { id: 'pr:15', number: 15, type: 'pull_request', title: 'Add versioned SQLite migrations', linkedPullRequests: [] }
  return [decision, pullRequest]
}

function renderStatus({ actor = 'HaKkaz', events = buildEvents(), eventIndex = 0, onChanged = () => {} } = {}) {
  return render(
    <LinkStatus event={events[eventIndex]} events={events} actor={actor} onChanged={onChanged} />,
  )
}

describe('LinkStatus (F3, F5–F9)', () => {
  beforeEach(() => vi.stubGlobal('fetch', vi.fn()))
  afterEach(() => vi.unstubAllGlobals())

  it('shows the status as text and the full history', () => {
    renderStatus()

    expect(screen.getByText('1 待確認')).toBeInTheDocument()
    expect(screen.getByText('待確認', { selector: '.link-badge' })).toBeInTheDocument()
    const history = screen.getByRole('list', { name: '歷程' })
    expect(history).toHaveTextContent('iris2617 建立了關聯')
    expect(history).toHaveTextContent('實作 links 資料表')
  })

  it('offers confirm and dispute to another member, but not withdraw', () => {
    renderStatus({ actor: 'HaKkaz' })
    expect(screen.getByRole('button', { name: '確認' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '提出疑問' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '撤回' })).not.toBeInTheDocument()
  })

  it('hides confirm from the link creator (§11)', () => {
    renderStatus({ actor: 'iris2617' })
    expect(screen.queryByRole('button', { name: '確認' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '撤回' })).toBeInTheDocument()
  })

  it('cannot send a dispute until a comment is written, then PATCHes it', async () => {
    const user = userEvent.setup()
    const onChanged = vi.fn()
    respond(200, { id: 1, status: 'disputed' })
    renderStatus({ onChanged })

    await user.click(screen.getByRole('button', { name: '提出疑問' }))
    const submit = screen.getByRole('button', { name: '送出疑問' })
    expect(submit).toBeDisabled()

    await user.type(screen.getByLabelText('留言（必填）'), '   ')
    expect(submit).toBeDisabled()

    await user.type(screen.getByLabelText('留言（必填）'), 'migration 在 #16')
    await user.click(submit)

    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe('/api/links/1')
    expect(init.method).toBe('PATCH')
    expect(JSON.parse(init.body)).toEqual({ action: 'dispute', actor: 'HaKkaz', comment: 'migration 在 #16' })
    expect(onChanged).toHaveBeenCalled()
  })

  it('withdraws through DELETE only after the creator confirms (F8)', async () => {
    const user = userEvent.setup()
    const onChanged = vi.fn()
    respond(200, { id: 1, status: 'withdrawn' })
    renderStatus({ actor: 'iris2617', onChanged })

    await user.click(screen.getByRole('button', { name: '撤回' }))
    expect(screen.getByText(/保留操作歷程/)).toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()
    await user.type(screen.getByLabelText('留言（選填）'), '  應連到 #16 ')
    await user.click(screen.getByRole('button', { name: '確定撤回' }))

    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe('/api/links/1')
    expect(init.method).toBe('DELETE')
    expect(JSON.parse(init.body)).toEqual({ actor: 'iris2617', comment: '應連到 #16' })
    expect(onChanged).toHaveBeenCalledOnce()
  })

  it('explains how to correct a confirmed link without bypassing the dispute', () => {
    renderStatus({ actor: 'iris2617', events: buildEvents('confirmed') })
    expect(screen.queryByRole('button', { name: '撤回' })).not.toBeInTheDocument()
    expect(screen.getByText(/請先提出疑問/)).toBeInTheDocument()
  })

  it('shows the backend detail when an action is refused', async () => {
    const user = userEvent.setup()
    respond(409, { detail: 'Link creator cannot confirm their own link' })
    renderStatus()

    await user.click(screen.getByRole('button', { name: '確認' }))
    await user.click(screen.getByRole('button', { name: '送出確認' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Link creator cannot confirm their own link',
    )
  })

  it('keeps a half-written comment when the 5-second poll re-renders (F10)', async () => {
    const user = userEvent.setup()
    const { rerender } = renderStatus()

    await user.click(screen.getByRole('button', { name: '提出疑問' }))
    await user.type(screen.getByLabelText('留言（必填）'), '還在打字')

    const polled = buildEvents()
    rerender(<LinkStatus event={polled[0]} events={polled} actor="HaKkaz" onChanged={() => {}} />)

    expect(screen.getByLabelText('留言（必填）')).toHaveValue('還在打字')
  })

  it('keeps the draft but blocks sending when someone else changed the status', async () => {
    const user = userEvent.setup()
    const { rerender } = renderStatus()

    await user.click(screen.getByRole('button', { name: '確認' }))
    await user.type(screen.getByLabelText('留言（選填）'), 'looks right')

    const polled = buildEvents('confirmed')
    rerender(<LinkStatus event={polled[0]} events={polled} actor="HaKkaz" onChanged={() => {}} />)

    expect(screen.getByLabelText('留言（選填）')).toHaveValue('looks right')
    expect(screen.getByRole('button', { name: '送出確認' })).toBeDisabled()
    expect(screen.getByRole('status')).toHaveTextContent('剛被其他人更新')
  })

  it('lists the decisions linked to a PR when a PR is selected', () => {
    renderStatus({ eventIndex: 1 })
    expect(screen.getByText('Database uses SQLite')).toBeInTheDocument()
  })

  it('tells the user what to do when nothing is linked yet', () => {
    const events = buildEvents()
    events[0].linkedPullRequests = []
    renderStatus({ events })
    expect(screen.getByText(/拉一條線到相關的 PR/)).toBeInTheDocument()
  })
})
