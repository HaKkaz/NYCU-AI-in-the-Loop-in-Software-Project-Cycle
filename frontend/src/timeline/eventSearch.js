export function matchesEventQuery(event, query) {
  const search = query.trim().toLocaleLowerCase()
  if (/^#\d+$/.test(search)) {
    return event.type === 'pull_request' && event.number === Number(search.slice(1))
  }
  const content = [
    event.number ? `#${event.number}` : '',
    event.title,
    event.summary,
    event.why,
    event.author,
  ].join(' ').toLocaleLowerCase()
  return content.includes(search)
}
