// Error thrown by the link API client. `message` is what the UI shows to the
// user (spec §11: API errors must surface `detail`, never fail silently).
export class LinkApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'LinkApiError'
    this.status = status
  }
}

// FastAPI returns `{"detail": "..."}` for our own errors (spec §10), but its
// built-in request validation returns `{"detail": [{"loc": [...], "msg": "..."}]}`.
export function formatErrorDetail(detail, status) {
  if (typeof detail === 'string' && detail.trim()) return detail

  if (Array.isArray(detail) && detail.length > 0) {
    return detail
      .map((item) => {
        if (typeof item === 'string') return item
        const field = Array.isArray(item?.loc) ? item.loc.at(-1) : null
        const message = item?.msg ?? JSON.stringify(item)
        return field ? `${field}: ${message}` : message
      })
      .join('; ')
  }

  return `Request failed (${status})`
}
