// In-browser stand-in for the link endpoints while the FastAPI routes are not
// merged yet (VITE_USE_MOCK_API=true). It writes into the same object that the
// mock timeline returns, so the next 5-second poll shows the change.
// It only lives in one browser tab: two people need the real backend.
import { LinkApiError } from './errors.js'
import { mockTimelineResponse } from '../timeline/timelineMock.js'

const MOCK_DELAY_MS = 120
const initialLinks = JSON.parse(JSON.stringify(mockTimelineResponse.links))
let nextLinkId = 100
let nextEventId = 1000

function delay() {
  return new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))
}

function copy(value) {
  return JSON.parse(JSON.stringify(value))
}

function isBlank(value) {
  return typeof value !== 'string' || value.trim() === ''
}

export function resetMockLinks() {
  mockTimelineResponse.links = copy(initialLinks)
}

export async function mockCreateLink({ decision_id, pr_number, actor, comment = null }) {
  await delay()

  if (isBlank(actor)) {
    throw new LinkApiError('actor must not be empty. Enter your name before creating a link.', 422)
  }
  if (!mockTimelineResponse.decisions.some((decision) => decision.id === decision_id)) {
    throw new LinkApiError(`Decision '${decision_id}' was not found in DECISIONS.md`, 404)
  }
  if (!mockTimelineResponse.pull_requests.some((pr) => pr.number === pr_number)) {
    throw new LinkApiError(`Pull request #${pr_number} was not found`, 404)
  }

  const duplicate = mockTimelineResponse.links.find(
    (link) => link.decision_id === decision_id && link.pr_number === pr_number,
  )
  if (duplicate) {
    throw new LinkApiError(
      `Decision '${decision_id}' is already linked to PR #${pr_number} (link ${duplicate.id}, status ${duplicate.status}). Withdraw it before linking again.`,
      409,
    )
  }

  const at = new Date().toISOString()
  const id = nextLinkId++
  const link = {
    id,
    decision_id,
    pr_number,
    status: 'pending',
    created_by: actor.trim(),
    created_at: at,
    updated_at: at,
    events: [
      { id: nextEventId++, link_id: id, actor: actor.trim(), action: 'create', comment, at },
    ],
  }
  mockTimelineResponse.links.push(link)
  return copy(link)
}

// Spec §7 table. `who`: 'creator', 'other' (anyone but the creator) or 'anyone'.
const TRANSITIONS = {
  pending: {
    confirm: { next: 'confirmed', who: 'other' },
    dispute: { next: 'disputed', who: 'other' },
    withdraw: { next: 'withdrawn', who: 'creator' },
  },
  disputed: {
    respond: { next: 'pending', who: 'creator' },
    withdraw: { next: 'withdrawn', who: 'creator' },
  },
  confirmed: {
    dispute: { next: 'disputed', who: 'anyone' },
  },
}

const COMMENT_REQUIRED = new Set(['dispute', 'respond'])

export async function mockUpdateLink(linkId, { action, actor, comment = null }) {
  await delay()

  const index = mockTimelineResponse.links.findIndex((link) => link.id === linkId)
  if (index === -1) {
    throw new LinkApiError(`Link ${linkId} was not found or has been withdrawn`, 404)
  }
  if (isBlank(actor)) {
    throw new LinkApiError('actor must not be empty. Enter your name first.', 422)
  }

  const link = mockTimelineResponse.links[index]
  const name = actor.trim()
  const rule = TRANSITIONS[link.status]?.[action]
  if (!rule) {
    throw new LinkApiError(`Cannot ${action} a link whose status is ${link.status}`, 409)
  }

  const creator = link.created_by === name
  if (rule.who === 'other' && creator) {
    throw new LinkApiError(`Link creator cannot ${action} their own link`, 409)
  }
  if (rule.who === 'creator' && !creator) {
    throw new LinkApiError(`Only the link creator (${link.created_by}) can ${action} this link`, 409)
  }
  if (COMMENT_REQUIRED.has(action) && isBlank(comment)) {
    throw new LinkApiError(`comment is required for ${action}. Explain the problem or your answer.`, 422)
  }

  const at = new Date().toISOString()
  const updated = {
    ...link,
    status: rule.next,
    updated_at: at,
    events: [...link.events, { id: nextEventId++, link_id: link.id, actor: name, action, comment, at }],
  }

  // GET /api/timeline does not return withdrawn links (spec §10).
  if (updated.status === 'withdrawn') mockTimelineResponse.links.splice(index, 1)
  else mockTimelineResponse.links[index] = updated

  return copy(updated)
}
