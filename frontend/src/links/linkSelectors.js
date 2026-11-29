import { statusLabel } from './status.js'

// F3: both decision and PR nodes list every related link.
// Links arrive attached to their decision, so a PR collects them from all decisions.
export function linksForEvent(events, event) {
  if (!event) return []

  if (event.type === 'decision') {
    return event.linkedPullRequests.map((link) => ({ ...link, decisionTitle: event.title }))
  }

  if (event.type === 'pull_request' && event.number != null) {
    return events
      .filter((candidate) => candidate.type === 'decision')
      .flatMap((decision) =>
        decision.linkedPullRequests
          .filter((link) => link.prNumber === event.number)
          .map((link) => ({ ...link, decisionTitle: decision.title })),
      )
  }

  return []
}

const SUMMARY_ORDER = ['confirmed', 'pending', 'disputed']

// "2 已確認 · 1 待確認" (spec F2 wording).
export function summarizeStatuses(links) {
  return SUMMARY_ORDER.map((status) => {
    const count = links.filter((link) => link.status === status).length
    return count > 0 ? `${count} ${statusLabel(status)}` : null
  })
    .filter(Boolean)
    .join(' · ')
}
