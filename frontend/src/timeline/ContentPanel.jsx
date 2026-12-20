function formatDate(value) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  return new Intl.DateTimeFormat('zh-TW', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date(value))
}

// The detail panel for the selected card. It is only on screen while a card is
// selected, so there is no empty state: closing it gives the board the full width.
// `children` go under the facts line; the link picker is placed there.
export default function ContentPanel({ event, onClose, children }) {
  if (!event) return null

  return (
    <aside className="content-panel" aria-label="詳細資料">
      <div className="content-panel__top">
        <div className="content-panel__type">
          {event.type === 'decision' ? '決策' : `PR #${event.number}`}
          {event.state === 'open' && ' · 未合併'}
        </div>
        {onClose && (
          <button
            type="button"
            className="content-panel__close"
            aria-label="關閉詳細資料"
            title="關閉（Esc）"
            onClick={onClose}
          >
            <span aria-hidden="true">×</span>
          </button>
        )}
      </div>
      <h2>{event.title}</h2>
      <div className="content-panel__facts">
        <span>{event.author}</span>
        <span aria-hidden="true">·</span>
        <time dateTime={event.occurredAt}>{formatDate(event.occurredAt)}</time>
      </div>

      {children}

      <p className="content-panel__summary">
        {event.summary || '沒有提供說明。'}
      </p>
      {event.why && <p className="content-panel__summary"><strong>原因</strong><br />{event.why}</p>}
      {event.raw && (
        <details className="decision-source">
          <summary>查看決策原文</summary>
          <pre>{event.raw}</pre>
        </details>
      )}

      {event.sourceUrl ? (
        <a className="source-link" href={event.sourceUrl} target="_blank" rel="noreferrer">
          {event.sourceLabel}
          <span aria-hidden="true">↗</span>
        </a>
      ) : (
        <div className="source-label">來源 {event.sourceLabel}</div>
      )}
    </aside>
  )
}

