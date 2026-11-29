// Spec §11: status must always be shown as text, never by colour alone.
export const STATUS_LABELS = {
  pending: '待確認',
  confirmed: '已確認',
  disputed: '有疑問',
  withdrawn: '已撤回',
}

export function statusLabel(status) {
  return STATUS_LABELS[status] ?? status
}
