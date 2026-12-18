import { LinkApiError, formatErrorDetail } from './errors.js'
import { mockCreateLink, mockUpdateLink } from './linksMock.js'

export { LinkApiError } from './errors.js'

const LINKS_ENDPOINT = '/api/links'

function shouldUseMock() {
  return import.meta.env.VITE_USE_MOCK_API === 'true'
}

// Optional comments are sent as `null` when blank so the backend never stores
// whitespace-only text (spec §7 rule 2 treats blank as missing).
export function normalizeComment(comment) {
  if (typeof comment !== 'string') return null
  const trimmed = comment.trim()
  return trimmed.length > 0 ? trimmed : null
}

function normalizeActor(actor) {
  return typeof actor === 'string' ? actor.trim() : actor
}

export async function sendJson(url, method, body) {
  let response
  try {
    response = await fetch(url, {
      method,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })
  } catch {
    throw new LinkApiError('Cannot reach the server. Check that the backend is running.', 0)
  }

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    throw new LinkApiError(formatErrorDetail(payload?.detail, response.status), response.status)
  }
  return payload
}

// F4 — POST /api/links. Resolves with the created Link (status `pending`).
export function createLink({ decisionId, prNumber, actor, comment = null }) {
  const body = {
    decision_id: decisionId,
    pr_number: prNumber,
    actor: normalizeActor(actor),
    comment: normalizeComment(comment),
  }

  if (shouldUseMock()) return mockCreateLink(body)
  return sendJson(LINKS_ENDPOINT, 'POST', body)
}

// F5–F8 — DELETE uses the same withdrawal rules and retains the event history.
export function updateLink(linkId, { action, actor, comment = null }) {
  const body = {
    actor: normalizeActor(actor),
    comment: normalizeComment(comment),
  }

  if (shouldUseMock()) return mockUpdateLink(Number(linkId), { action, ...body })
  const url = `${LINKS_ENDPOINT}/${encodeURIComponent(linkId)}`
  if (action === 'withdraw') return sendJson(url, 'DELETE', body)
  return sendJson(url, 'PATCH', { action, ...body })
}
