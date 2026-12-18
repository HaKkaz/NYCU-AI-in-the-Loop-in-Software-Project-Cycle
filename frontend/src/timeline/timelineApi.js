import { formatErrorDetail } from '../api/errors.js'
import { mockTimelineResponse } from './timelineMock.js'

const TIMELINE_ENDPOINT = '/api/timeline'
const MOCK_DELAY_MS = 180

function normalizeType(value) {
  if (value === 'pr' || value === 'pull-request') return 'pull_request'
  if (value === 'pull_request' || value === 'decision') return value
  return 'decision'
}

// Spec §8 PRs have no `id`, only `number`. Deriving the id from the number keeps
// it stable across polls, so selection and drag state survive a refresh (F10).
function pullRequestKey(number) {
  return number == null ? '' : `pr:${number}`
}

function normalizeLink(link) {
  const number = link.number ?? link.prNumber ?? link.pr_number ?? link.pull_request?.number ?? null
  return {
    id: String(link.id ?? link.link_id ?? ''),
    decisionId: String(link.decisionId ?? link.decision_id ?? link.decision?.id ?? ''),
    pullRequestId: String(
      link.pullRequestId ??
        link.pull_request_id ??
        link.pr_id ??
        link.pull_request?.id ??
        pullRequestKey(number),
    ),
    number,
    prNumber: number,
    title: link.title ?? link.pull_request?.title ?? 'Related pull request',
    url: link.url ?? link.html_url ?? link.pull_request?.url ?? null,
    status: link.status ?? 'pending',
    createdBy: link.createdBy ?? link.created_by ?? null,
    createdAt: link.createdAt ?? link.created_at ?? null,
    events: link.events ?? [],
  }
}

function attachTopLevelLinks(items, links = [], pullRequests = []) {
  const linksByDecision = new Map()
  const pullRequestsByNumber = new Map(
    pullRequests.map((pullRequest) => [pullRequest.number, pullRequest]),
  )

  for (const link of links) {
    const decisionId = String(link.decision_id ?? link.decision?.id ?? '')
    if (!decisionId) continue
    const pullRequest = pullRequestsByNumber.get(link.pr_number ?? link.number)
    const existing = linksByDecision.get(decisionId) ?? []
    existing.push(
      normalizeLink({
        ...link,
        title: link.title ?? pullRequest?.title,
        url: link.url ?? pullRequest?.url,
      }),
    )
    linksByDecision.set(decisionId, existing)
  }

  return items.map((item) => {
    if (normalizeType(item.event_type ?? item.type) !== 'decision') return item
    const itemId = String(item.id ?? item.decision_id ?? '')
    return {
      ...item,
      linked_pull_requests:
        item.linked_pull_requests ?? item.links ?? linksByDecision.get(itemId) ?? [],
    }
  })
}

function extractItems(payload) {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.items)) return payload.items
  if (Array.isArray(payload?.events)) return payload.events

  const decisions = (payload?.decisions ?? []).map((decision) => ({
    source_url: payload.repo ? `https://github.com/${payload.repo}/blob/HEAD/DECISIONS.md` : null,
    ...decision,
    event_type: 'decision',
  }))
  const pullRequests = (payload?.pull_requests ?? payload?.prs ?? []).map(
    (pullRequest) => ({
      ...pullRequest,
      event_type: 'pull_request',
    }),
  )

  return attachTopLevelLinks(
    [...decisions, ...pullRequests],
    payload?.links,
    pullRequests,
  )
}

function normalizeEvent(event, index) {
  const type = normalizeType(event.event_type ?? event.type)
  const occurredAt =
    event.occurred_at ??
    event.merged_at ??
    event.created_at ??
    event.date ??
    new Date(0).toISOString()

  return {
    id: String(
      event.id ??
        event.event_id ??
        ((type === 'pull_request' && pullRequestKey(event.number)) || `${type}:${index}`),
    ),
    type,
    number: event.number ?? null,
    state: event.state,
    why: event.why,
    raw: event.raw,
    title:
      event.title ??
      event.name ??
      (type === 'decision' ? 'Untitled decision' : 'Untitled pull request'),
    summary: event.description ?? event.summary ?? event.body ?? event.what ?? '',
    occurredAt,
    author:
      event.author?.login ?? event.author ?? event.owner ?? event.led_by ?? 'Unknown',
    sourceUrl: event.source_url ?? event.html_url ?? event.url ?? null,
    sourceLabel:
      event.source_label ??
      (type === 'decision' ? 'DECISIONS.md' : '在 GitHub 查看 PR'),
    linkedPullRequests: (
      event.linked_pull_requests ??
      event.links ??
      []
    ).map(normalizeLink),
  }
}

export function normalizeTimelineResponse(payload) {
  return extractItems(payload)
    .map(normalizeEvent)
    .sort((left, right) => {
      return new Date(right.occurredAt) - new Date(left.occurredAt)
    })
}

function waitForMock(signal) {
  return new Promise((resolve, reject) => {
    const timeoutId = window.setTimeout(resolve, MOCK_DELAY_MS)
    signal?.addEventListener(
      'abort',
      () => {
        window.clearTimeout(timeoutId)
        reject(new DOMException('Request aborted', 'AbortError'))
      },
      { once: true },
    )
  })
}

function readTimeline(payload) {
  return {
    events: normalizeTimelineResponse(payload),
    repo: payload.repo,
    warnings: payload.warnings ?? [],
  }
}

export async function getTimeline({ signal, refresh = false } = {}) {
  if (import.meta.env.VITE_USE_MOCK_API === 'true') {
    await waitForMock(signal)
    return readTimeline(mockTimelineResponse)
  }

  const url = refresh ? `${TIMELINE_ENDPOINT}?refresh=1` : TIMELINE_ENDPOINT
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal,
  })

  if (!response.ok) {
    const detail = await response.json().catch(() => null)
    throw new Error(formatErrorDetail(detail?.detail, response.status))
  }

  return readTimeline(await response.json())
}

