function formatDate(value) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  return new Intl.DateTimeFormat('zh-TW', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date(value))
}

export default function ContentPanel({ event, children }) {
  if (!event) {
    return (
      <aside className="content-panel content-panel--empty">
        <span className="content-panel__empty-icon">↖</span>
        <h2>檢視原文與關聯</h2>
        <p>請點選一張決策或 PR 卡片。</p>
      </aside>
    )
  }

  return (
    <aside className="content-panel" aria-label="詳細資料">
      <div className="content-panel__type">
        {event.type === 'decision' ? '決策' : `PR #${event.number}`}
        {event.state === 'open' && ' · 未合併'}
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

