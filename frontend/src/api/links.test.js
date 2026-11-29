import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createLink, normalizeComment } from './links.js'
import { formatErrorDetail } from './errors.js'
import { mockCreateLink, resetMockLinks } from './linksMock.js'

function jsonResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  }
}

describe('createLink (F4, POST /api/links)', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('posts the spec §10 body with a trimmed actor and comment', async () => {
    fetch.mockResolvedValue(jsonResponse(201, { id: 7, status: 'pending' }))

    const link = await createLink({
      decisionId: '2026-09-21-initial-code-steward',
      prNumber: 3,
      actor: '  Alex ',
      comment: '  實作在這裡  ',
    })

    expect(link).toEqual({ id: 7, status: 'pending' })
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe('/api/links')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({
      decision_id: '2026-09-21-initial-code-steward',
      pr_number: 3,
      actor: 'Alex',
      comment: '實作在這裡',
    })
  })

  it('sends a blank optional comment as null', async () => {
    fetch.mockResolvedValue(jsonResponse(201, { id: 8 }))
    await createLink({ decisionId: 'd', prNumber: 1, actor: 'Sam', comment: '   ' })
    expect(JSON.parse(fetch.mock.calls[0][1].body).comment).toBeNull()
  })

  it('surfaces the backend detail on 409 so the user sees why', async () => {
    fetch.mockResolvedValue(
      jsonResponse(409, { detail: 'Decision d is already linked to PR #1' }),
    )
    await expect(
      createLink({ decisionId: 'd', prNumber: 1, actor: 'Sam' }),
    ).rejects.toMatchObject({ status: 409, message: 'Decision d is already linked to PR #1' })
  })

  it('falls back to the status code when the body is not JSON', async () => {
    fetch.mockResolvedValue({ ok: false, status: 503, json: () => Promise.reject(new Error()) })
    await expect(
      createLink({ decisionId: 'd', prNumber: 1, actor: 'Sam' }),
    ).rejects.toMatchObject({ status: 503, message: 'Request failed (503)' })
  })

  it('reports a network failure instead of failing silently', async () => {
    fetch.mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(
      createLink({ decisionId: 'd', prNumber: 1, actor: 'Sam' }),
    ).rejects.toMatchObject({ status: 0 })
  })
})

describe('formatErrorDetail', () => {
  it('joins FastAPI validation errors with their field names', () => {
    expect(
      formatErrorDetail(
        [
          { loc: ['body', 'pr_number'], msg: 'Input should be a valid integer' },
          { loc: ['body', 'actor'], msg: 'Field required' },
        ],
        422,
      ),
    ).toBe('pr_number: Input should be a valid integer; actor: Field required')
  })
})

describe('normalizeComment', () => {
  it('returns null for missing or whitespace-only text', () => {
    expect(normalizeComment(undefined)).toBeNull()
    expect(normalizeComment(' \n ')).toBeNull()
    expect(normalizeComment(' ok ')).toBe('ok')
  })
})

describe('mockCreateLink mirrors the F4 backend rules', () => {
  afterEach(() => resetMockLinks())

  it('creates a pending link with a create event', async () => {
    const link = await mockCreateLink({
      decision_id: '2026-09-21-initial-code-steward',
      pr_number: 6,
      actor: 'Sam',
      comment: null,
    })
    expect(link).toMatchObject({ status: 'pending', created_by: 'Sam', pr_number: 6 })
    expect(link.events).toEqual([
      expect.objectContaining({ action: 'create', actor: 'Sam' }),
    ])
  })

  it('rejects a duplicate active pair with 409', async () => {
    await expect(
      mockCreateLink({ decision_id: '2026-11-29-database-uses-sqlite', pr_number: 15, actor: 'Sam' }),
    ).rejects.toMatchObject({ status: 409 })
  })

  it('rejects an unknown decision or PR with 404', async () => {
    await expect(
      mockCreateLink({ decision_id: 'nope', pr_number: 6, actor: 'Sam' }),
    ).rejects.toMatchObject({ status: 404 })
    await expect(
      mockCreateLink({ decision_id: '2026-09-21-initial-code-steward', pr_number: 999, actor: 'Sam' }),
    ).rejects.toMatchObject({ status: 404 })
  })
})
