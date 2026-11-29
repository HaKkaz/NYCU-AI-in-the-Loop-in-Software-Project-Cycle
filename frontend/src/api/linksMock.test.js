import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockCreateLink, mockUpdateLink, resetMockLinks } from './linksMock.js'
import { updateLink } from './links.js'
import { mockTimelineResponse } from '../timeline/timelineMock.js'

const DECISION = '2026-09-21-initial-code-steward'

async function newPendingLink(createdBy = 'Alex') {
  return mockCreateLink({ decision_id: DECISION, pr_number: 6, actor: createdBy, comment: null })
}

describe('mockUpdateLink follows the §7 state machine', () => {
  afterEach(() => resetMockLinks())

  it('pending → confirmed by another member, with an event', async () => {
    const link = await newPendingLink()
    const updated = await mockUpdateLink(link.id, { action: 'confirm', actor: 'Sam' })
    expect(updated.status).toBe('confirmed')
    expect(updated.events.map((event) => event.action)).toEqual(['create', 'confirm'])
  })

  it('rejects the creator confirming their own link with 409', async () => {
    const link = await newPendingLink()
    await expect(
      mockUpdateLink(link.id, { action: 'confirm', actor: 'Alex' }),
    ).rejects.toMatchObject({ status: 409, message: 'Link creator cannot confirm their own link' })
  })

  it('requires a non-blank comment to dispute (422)', async () => {
    const link = await newPendingLink()
    await expect(
      mockUpdateLink(link.id, { action: 'dispute', actor: 'Sam', comment: '   ' }),
    ).rejects.toMatchObject({ status: 422 })
  })

  it('pending → disputed → pending when the creator responds', async () => {
    const link = await newPendingLink()
    await mockUpdateLink(link.id, { action: 'dispute', actor: 'Sam', comment: '實作在 #5' })
    const responded = await mockUpdateLink(link.id, {
      action: 'respond',
      actor: 'Alex',
      comment: '#6 也改了相關文件',
    })
    expect(responded.status).toBe('pending')
  })

  it('only the creator may respond', async () => {
    const link = await newPendingLink()
    await mockUpdateLink(link.id, { action: 'dispute', actor: 'Sam', comment: 'why?' })
    await expect(
      mockUpdateLink(link.id, { action: 'respond', actor: 'Sam', comment: 'me again' }),
    ).rejects.toMatchObject({ status: 409 })
  })

  it('anyone, including the creator, may dispute a confirmed link', async () => {
    const link = await newPendingLink()
    await mockUpdateLink(link.id, { action: 'confirm', actor: 'Sam' })
    const disputed = await mockUpdateLink(link.id, {
      action: 'dispute',
      actor: 'Alex',
      comment: '連錯了',
    })
    expect(disputed.status).toBe('disputed')
  })

  it('rejects transitions outside the table with 409', async () => {
    const link = await newPendingLink()
    await expect(
      mockUpdateLink(link.id, { action: 'respond', actor: 'Alex', comment: 'x' }),
    ).rejects.toMatchObject({ status: 409 })
  })

  it('withdraw removes the link from the timeline and allows re-creating the pair', async () => {
    const link = await newPendingLink()
    await expect(
      mockUpdateLink(link.id, { action: 'withdraw', actor: 'Sam' }),
    ).rejects.toMatchObject({ status: 409 })

    const withdrawn = await mockUpdateLink(link.id, { action: 'withdraw', actor: 'Alex' })
    expect(withdrawn.status).toBe('withdrawn')
    expect(mockTimelineResponse.links.some((item) => item.id === link.id)).toBe(false)

    await expect(
      mockUpdateLink(link.id, { action: 'confirm', actor: 'Sam' }),
    ).rejects.toMatchObject({ status: 404 })
    await expect(newPendingLink()).resolves.toMatchObject({ status: 'pending' })
  })
})

describe('updateLink (PATCH /api/links/{id})', () => {
  beforeEach(() => vi.stubGlobal('fetch', vi.fn()))
  afterEach(() => vi.unstubAllGlobals())

  it('sends the action, trimmed actor and comment', async () => {
    fetch.mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve({ id: 3 }) })

    await updateLink('3', { action: 'dispute', actor: ' Sam ', comment: ' PR #3 只改了文件 ' })

    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe('/api/links/3')
    expect(init.method).toBe('PATCH')
    expect(JSON.parse(init.body)).toEqual({
      action: 'dispute',
      actor: 'Sam',
      comment: 'PR #3 只改了文件',
    })
  })
})
