// Spec §7 link state machine, as seen from the frontend. It decides which
// buttons to show (§11). The backend still enforces every rule (§7 rule 3),
// so this is a convenience, not a security check.

export const ACTION_LABELS = {
  confirm: '確認',
  dispute: '提出疑問',
  respond: '回應',
  withdraw: '撤回',
}

export const SUBMIT_LABELS = {
  confirm: '送出確認',
  dispute: '送出疑問',
  respond: '送出回應',
  withdraw: '確定撤回',
}

export const EVENT_LABELS = {
  create: '建立了關聯',
  confirm: '確認了關聯',
  dispute: '提出疑問',
  respond: '回應了疑問',
  withdraw: '撤回了關聯',
}

// §7: a comment is required for dispute and respond; blank counts as missing.
const COMMENT_REQUIRED = new Set(['dispute', 'respond'])

export function requiresComment(action) {
  return COMMENT_REQUIRED.has(action)
}

export function isCreator(link, actor) {
  return Boolean(actor) && link.createdBy === actor
}

export function availableActions(link, actor) {
  if (!actor) return []
  const creator = isCreator(link, actor)

  switch (link.status) {
    case 'pending':
      return creator ? ['withdraw'] : ['confirm', 'dispute']
    case 'disputed':
      return creator ? ['respond', 'withdraw'] : []
    case 'confirmed':
      return ['dispute']
    default:
      return []
  }
}
