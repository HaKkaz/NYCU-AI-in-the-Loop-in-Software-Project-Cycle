const typeLabels = {
  decision: 'Decision',
  pull_request: 'Pull request',
}

const typeIcons = {
  decision: 'D',
  pull_request: 'PR',
}

function formatDate(value) {
  return new Intl.DateTimeFormat('en', {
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
          <span>{typeLabels[event.type]}</span>
          <time dateTime={event.occurredAt}>{formatDate(event.occurredAt)}</time>
        </span>
        <strong>{event.title}</strong>
        <span className="event-card__summary">
          {event.summary || 'No additional description.'}
        </span>
        <span className="event-card__meta">
          <span>by {event.author}</span>
          {children}
        </span>
      </span>
    </button>
  )
}
