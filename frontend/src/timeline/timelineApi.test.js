import { describe, expect, it } from 'vitest'
import { normalizeTimelineResponse } from './timelineApi.js'

describe('normalizeTimelineResponse', () => {
  it('combines decisions, pull requests, and top-level links', () => {
    const events = normalizeTimelineResponse({
      decisions: [
        {
          id: 'decision:1',
          title: 'Choose SQLite',
          date: '2026-11-20T09:00:00Z',
          author: 'iris2617',
        },
      ],
      pull_requests: [
        {
          id: 'pr:14',
          number: 14,
          title: 'Add schema',
          created_at: '2026-11-21T09:00:00Z',
          author: { login: 'iris2617' },
        },
      ],
      links: [
        {
          id: 3,
          decision_id: 'decision:1',
          pull_request_id: 'pr:14',
          pr_number: 14,
          title: 'Add schema',
          status: 'confirmed',
        },
      ],
    })

    expect(events).toHaveLength(2)
    expect(events[0]).toMatchObject({
      id: 'pr:14',
      type: 'pull_request',
      author: 'iris2617',
    })
    expect(events[1].linkedPullRequests[0]).toMatchObject({
      pullRequestId: 'pr:14',
      status: 'confirmed',
    })
  })

  it('reads the spec §10 shape with stable PR ids and full link data', () => {
    const payload = {
      decisions: [
        {
          id: '2026-11-29-database-uses-sqlite',
          date: '2026-11-29',
          title: 'Database uses SQLite',
          what: 'Persist links in SQLite.',
          led_by: 'HaKkaz',
        },
      ],
      pull_requests: [
        { number: 15, title: 'Add schema', author: 'iris2617', merged_at: '2026-11-29T05:40:00Z', url: 'https://example.test/15' },
        { number: 12, title: 'React foundation', author: 'u7chi', created_at: '2026-11-28T09:00:00Z' },
      ],
      links: [
        {
          id: 1,
          decision_id: '2026-11-29-database-uses-sqlite',
          pr_number: 15,
          status: 'pending',
          created_by: 'iris2617',
          events: [{ id: 1, actor: 'iris2617', action: 'create', comment: null, at: '2026-11-29T05:45:00Z' }],
        },
      ],
    }

    const events = normalizeTimelineResponse(payload)
    const pr15 = events.find((event) => event.number === 15)
    expect(pr15.id).toBe('pr:15')

    // A new PR arriving in the next poll must not change existing ids (F10).
    const nextEvents = normalizeTimelineResponse({
      ...payload,
      pull_requests: [{ number: 16, title: 'New', created_at: '2026-11-30T00:00:00Z' }, ...payload.pull_requests],
    })
    expect(nextEvents.find((event) => event.number === 15).id).toBe('pr:15')

    const decision = events.find((event) => event.type === 'decision')
    expect(decision).toMatchObject({ summary: 'Persist links in SQLite.', author: 'HaKkaz' })
    expect(decision.linkedPullRequests[0]).toMatchObject({
      id: '1',
      decisionId: '2026-11-29-database-uses-sqlite',
      pullRequestId: 'pr:15',
      prNumber: 15,
      title: 'Add schema',
      url: 'https://example.test/15',
      createdBy: 'iris2617',
      events: [expect.objectContaining({ action: 'create' })],
    })
  })

  it('accepts an items response and sorts it newest first', () => {
    const events = normalizeTimelineResponse({
      items: [
        {
          id: 'decision:old',
          event_type: 'decision',
          title: 'Old decision',
          occurred_at: '2026-09-01T00:00:00Z',
        },
        {
          id: 'pr:new',
          event_type: 'pr',
          title: 'New PR',
          occurred_at: '2026-11-01T00:00:00Z',
        },
      ],
    })

    expect(events.map((event) => event.id)).toEqual(['pr:new', 'decision:old'])
    expect(events[0].type).toBe('pull_request')
  })
})

