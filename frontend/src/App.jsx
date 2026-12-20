import { useCallback, useEffect, useMemo, useState } from 'react'
import IdentityInput from './links/IdentityInput.jsx'
import LinkBoard from './links/LinkBoard.jsx'
import LinkPicker from './links/LinkPicker.jsx'
import LinkStatus from './links/LinkStatus.jsx'
import { useActor } from './links/identity.js'
import ContentPanel from './timeline/ContentPanel.jsx'
import { matchesEventQuery } from './timeline/eventSearch.js'
import { useTimeline } from './timeline/useTimeline.js'

const filters = [
  { value: 'all', label: '全部' },
  { value: 'decision', label: '決策' },
  { value: 'pull_request', label: 'PR' },
]

function formatUpdatedAt(value) {
  if (!value) return '尚未同步'
  return `上次同步 ${new Intl.DateTimeFormat('zh-TW', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(value)}`
}

export default function App() {
  const {
    events, repo, warnings, error, isLoading, isRefreshing, lastUpdatedAt, refresh, reloadLinks,
  } = useTimeline()
  const [activeFilter, setActiveFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  // Pulling a line selects its card without opening the detail panel: the panel
  // takes width from the board, and the board must not move under a drag.
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [pickerSourceId, setPickerSourceId] = useState(null)
  const [actor, setActor] = useActor()

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const matchesType = activeFilter === 'all' || event.type === activeFilter
      return matchesType && matchesEventQuery(event, query)
    })
  }, [activeFilter, events, query])

  const closeDetail = useCallback(() => {
    // The close button leaves the page with the panel, so hand focus back to the card.
    document.querySelector('.event-card--selected')?.focus({ preventScroll: true })
    setSelectedId(null)
    setIsDetailOpen(false)
    setPickerSourceId(null)
  }, [])

  // A card the search or filter has hidden cannot stay selected.
  useEffect(() => {
    if (selectedId !== null && !filteredEvents.some((event) => event.id === selectedId)) {
      setSelectedId(null)
      setIsDetailOpen(false)
      setPickerSourceId(null)
    }
  }, [filteredEvents, selectedId])

  const selectedEvent =
    filteredEvents.find((event) => event.id === selectedId) ?? null
  const detailEvent = isDetailOpen ? selectedEvent : null
  // The link picker lives in the detail panel, so it is only open while the panel is.
  const pickerOpen = detailEvent !== null && pickerSourceId === selectedId

  // Esc closes one layer at a time. A text field, a link composer and the link
  // picker's list handle the key themselves. Otherwise an open link picker
  // closes first, and then the selection clears.
  // The listener runs in the capture phase, before any handler inside the page
  // has closed its own layer, so the page still looks the way the key found it.
  useEffect(() => {
    if (selectedId === null) return undefined
    const ownEscape = 'input, textarea, select, [role="dialog"], .link-picker__options'
    const onKeyDown = (event) => {
      if (event.key !== 'Escape' || event.isComposing) return
      if (event.target.closest?.(ownEscape)) return
      if (pickerOpen) setPickerSourceId(null)
      else closeDetail()
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [selectedId, pickerOpen, closeDetail])
  const decisionCount = events.filter((event) => event.type === 'decision').length
  const pullRequestCount = events.filter(
    (event) => event.type === 'pull_request',
  ).length
  const linkCount = events.reduce(
    (total, event) => total + event.linkedPullRequests.length,
    0,
  )

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Project Trace home">
          <span className="brand__mark" aria-hidden="true">
            PT
          </span>
          <span>
            <strong>Project Trace</strong>
            <small>{import.meta.env.VITE_USE_MOCK_API === 'true' ? '範例資料' : repo}</small>
          </span>
        </a>
        <IdentityInput actor={actor} onChange={setActor} />
        <div className="sync-state" aria-live="polite">
          <span className={isRefreshing ? 'sync-dot sync-dot--active' : 'sync-dot'} />
          <span>{isRefreshing ? '同步中…' : formatUpdatedAt(lastUpdatedAt)}</span>
          <button type="button" onClick={refresh} disabled={isLoading || isRefreshing}>
            重新載入
          </button>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <div>
            <h1>開發決策時間軸</h1>
            {repo && (
              <a className="source-link" href={`https://github.com/${repo}`} target="_blank" rel="noreferrer">
                {repo} ↗
              </a>
            )}
          </div>
          <dl className="stats" aria-label="時間軸統計">
            <div>
              <dt>決策</dt>
              <dd>{decisionCount}</dd>
            </div>
            <div>
              <dt>Pull requests</dt>
              <dd>{pullRequestCount}</dd>
            </div>
            <div>
              <dt>關聯</dt>
              <dd>{linkCount}</dd>
            </div>
          </dl>
        </section>

        <section className="workspace" aria-labelledby="workspace-title">
          <div className="workspace__header">
            <div>
              <h2 id="workspace-title">PR 與決策</h2>
            </div>
            <label className="search-field">
              <span className="sr-only">搜尋時間軸</span>
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜尋 PR 編號、標題、內容或作者"
              />
            </label>
          </div>

          <div className="filter-row" aria-label="篩選時間軸">
            {filters.map((filter) => (
              <button
                type="button"
                className={activeFilter === filter.value ? 'filter-chip filter-chip--active' : 'filter-chip'}
                aria-pressed={activeFilter === filter.value}
                onClick={() => setActiveFilter(filter.value)}
                key={filter.value}
              >
                {filter.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="error-banner" role="alert">
              <span>同步失敗。{lastUpdatedAt && '目前顯示上次同步的資料。'}{error}</span>
              <button type="button" onClick={refresh} disabled={isLoading || isRefreshing}>重試</button>
            </div>
          )}

          {warnings.length > 0 && (
            <div className="timeline-notice" role="status">
              <div>{warnings[0]}</div>
              {warnings.length > 1 && (
                <details>
                  <summary>其餘 {warnings.length - 1} 則提醒</summary>
                  {warnings.slice(1).map((warning, i) => <div key={i}>{warning}</div>)}
                </details>
              )}
            </div>
          )}

          <div className={`workspace__grid${detailEvent ? ' workspace__grid--detail-open' : ''}`}>
            <div className="timeline-pane">
              {isLoading ? (
                <div className="loading-state" role="status">
                  <span className="loader" aria-hidden="true" />
                  <span>正在載入 PR 與決策…</span>
                </div>
              ) : error && !lastUpdatedAt ? null : (
                <LinkBoard
                  events={filteredEvents}
                  allEvents={events}
                  filter={activeFilter}
                  selectedId={selectedId}
                  onSelect={(id) => {
                    setPickerSourceId(null)
                    setSelectedId(id)
                  }}
                  onOpenDetail={() => setIsDetailOpen(true)}
                  pickerOpen={pickerOpen}
                  actor={actor}
                  onChanged={reloadLinks}
                  onNeedActor={() => document.getElementById('identity-name')?.focus()}
                />
              )}
            </div>
            {detailEvent && (
              <div className="detail-column">
                <div className="detail-column__scroll" key={detailEvent.id}>
                  <ContentPanel event={detailEvent} onClose={closeDetail}>
                    <LinkPicker
                      source={detailEvent}
                      events={events}
                      actor={actor}
                      open={pickerOpen}
                      onOpen={() => setPickerSourceId(selectedId)}
                      onClose={() => setPickerSourceId((current) => current === selectedId ? null : current)}
                      onChanged={reloadLinks}
                      onNeedActor={() => document.getElementById('identity-name')?.focus()}
                    />
                  </ContentPanel>
                  <LinkStatus
                    event={detailEvent}
                    events={events}
                    actor={actor}
                    onChanged={reloadLinks}
                  />
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}

