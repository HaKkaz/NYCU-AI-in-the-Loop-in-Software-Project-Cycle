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
