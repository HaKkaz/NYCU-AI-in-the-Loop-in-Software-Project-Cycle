const typeLabels = {
  decision: 'Decision record',
  pull_request: 'Pull request',
}

function formatDate(value) {
  return new Intl.DateTimeFormat('en', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date(value))
}

export default function ContentPanel({ event }) {
  if (!event) {
    return (
      <aside className="content-panel content-panel--empty">
        <span className="content-panel__empty-icon">↖</span>
        <h2>Select an event</h2>
        <p>Choose a decision or pull request to inspect its context.</p>
      </aside>
    )
  }

  return (
    <aside className="content-panel" aria-label="Selected event details">
      <div className="content-panel__type">{typeLabels[event.type]}</div>
      <h2>{event.title}</h2>
      <div className="content-panel__facts">
        <span>{event.author}</span>
        <span aria-hidden="true">·</span>
        <time dateTime={event.occurredAt}>{formatDate(event.occurredAt)}</time>
      </div>

      <p className="content-panel__summary">
        {event.summary || 'No additional description was provided.'}
      </p>

      {event.sourceUrl ? (
        <a className="source-link" href={event.sourceUrl} target="_blank" rel="noreferrer">
          {event.sourceLabel}
          <span aria-hidden="true">↗</span>
        </a>
      ) : (
        <div className="source-label">Source: {event.sourceLabel}</div>
      )}

    </aside>
  )
}

