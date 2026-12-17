const typeIcons = {
  decision: 'D',
  pull_request: 'PR',
}

function formatDate(value) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  return new Intl.DateTimeFormat('zh-TW', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

// One decision or pull request. `children` go in the footer row, so the link
// feature can add a count or a status there without this card knowing about links.
export default function EventCard({ event, isSelected, onSelect, children }) {
  return (
    <button
      className={`event-card${isSelected ? ' event-card--selected' : ''}`}
      type="button"
      aria-pressed={isSelected}
      onClick={() => onSelect(event.id)}
    >
      <span className={`event-card__icon event-card__icon--${event.type}`}>
        {typeIcons[event.type]}
      </span>
      <span className="event-card__body">
        <span className="event-card__eyebrow">
          <span>
            {event.type === 'decision' ? '決策' : `PR #${event.number}`}
            {event.state === 'open' && ' · 未合併'}
          </span>
          <time dateTime={event.occurredAt}>{formatDate(event.occurredAt)}</time>
        </span>
        <strong>{event.title}</strong>
        <span className="event-card__summary">
          {event.summary || '沒有提供說明。'}
        </span>
        <span className="event-card__meta">
          <span>{event.author}</span>
          {children}
        </span>
      </span>
    </button>
  )
}
