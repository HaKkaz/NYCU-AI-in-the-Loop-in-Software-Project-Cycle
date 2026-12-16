import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import LinkComposer from './LinkComposer.jsx'

// These tests go through the real API client and stub only `fetch`, so they
// also check what the composer sends to POST /api/links.
function respond(status, body) {
  fetch.mockResolvedValueOnce({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  })
}

function buildEvents(linkedPullRequests = []) {
  return [
    {
      id: '2026-09-21-initial-code-steward',
      type: 'decision',
      title: 'Initial code steward',
      linkedPullRequests,
    },
    { id: 'pr:6', number: 6, type: 'pull_request', title: 'update part3 of Lab03', linkedPullRequests: [] },
  ]
}

const request = { decisionId: '2026-09-21-initial-code-steward', pullRequestId: 'pr:6' }

function renderComposer(props = {}) {
  return render(
    <LinkComposer
      request={request}
      events={buildEvents()}
      actor="Sam"
      onCancel={() => {}}
      onCreated={() => {}}
      {...props}
    />,
  )
}

describe('LinkComposer (F4)', () => {
  beforeEach(() => vi.stubGlobal('fetch', vi.fn()))
  afterEach(() => vi.unstubAllGlobals())

  it('creates the link with the optional comment', async () => {
    const user = userEvent.setup()
    const onCreated = vi.fn()
    respond(201, { id: 9, status: 'pending' })
    renderComposer({ onCreated })

    expect(screen.getByText('Initial code steward')).toBeInTheDocument()
    expect(screen.getByText('PR #6')).toBeInTheDocument()
    await user.type(screen.getByLabelText('備註（選填）'), '交接文件')
    await user.click(screen.getByRole('button', { name: '建立關聯' }))

    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({
      decision_id: '2026-09-21-initial-code-steward',
      pr_number: 6,
      actor: 'Sam',
      comment: '交接文件',
    })
    expect(onCreated).toHaveBeenCalledWith({ id: 9, status: 'pending' })
  })

  it('creates the link on Enter and keeps Shift+Enter for a new line', async () => {
    const user = userEvent.setup()
    const onCreated = vi.fn()
    respond(201, { id: 9, status: 'pending' })
    renderComposer({ onCreated })

    await user.type(screen.getByLabelText('備註（選填）'), '第一行{Shift>}{Enter}{/Shift}第二行')
    expect(fetch).not.toHaveBeenCalled()
    await user.keyboard('{Enter}')

    expect(JSON.parse(fetch.mock.calls[0][1].body).comment).toBe('第一行\n第二行')
    expect(onCreated).toHaveBeenCalledWith({ id: 9, status: 'pending' })
  })

  it('does not submit on the Enter that commits an input-method composition', () => {
    renderComposer()

    fireEvent.keyDown(screen.getByLabelText('備註（選填）'), { key: 'Enter', isComposing: true })
    expect(fetch).not.toHaveBeenCalled()
  })

  it('shows the backend detail and keeps the comment when creation fails', async () => {
    const user = userEvent.setup()
    respond(404, { detail: 'Pull request #6 was not found' })
    renderComposer()

    await user.type(screen.getByLabelText('備註（選填）'), 'keep me')
    await user.click(screen.getByRole('button', { name: '建立關聯' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Pull request #6 was not found')
    expect(screen.getByLabelText('備註（選填）')).toHaveValue('keep me')
    expect(screen.getByRole('button', { name: '建立關聯' })).toBeEnabled()
  })

  it('blocks a second active link for the same pair', () => {
    renderComposer({ events: buildEvents([{ id: '3', prNumber: 6, status: 'disputed' }]) })

    expect(screen.getByRole('status')).toHaveTextContent('已經有關聯（有疑問）')
    expect(screen.getByRole('button', { name: '建立關聯' })).toBeDisabled()
  })

  it('closes on Escape', async () => {
    const user = userEvent.setup()
    const onCancel = vi.fn()
    renderComposer({ onCancel })

    await user.keyboard('{Escape}')
    expect(onCancel).toHaveBeenCalled()
  })
})
