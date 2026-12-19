import { useRef, useState } from 'react'
import { matchesEventQuery } from '../timeline/eventSearch.js'
import LinkComposer from './LinkComposer.jsx'
import { linksForEvent } from './linkSelectors.js'

export default function LinkPicker({
  source, events, actor, open, onOpen, onClose, onChanged, onNeedActor,
}) {
  const [query, setQuery] = useState('')
  const [targetId, setTargetId] = useState(null)
  const [notice, setNotice] = useState('')
  const buttonRef = useRef(null)
  const isDecision = source.type === 'decision'
  const targetLabel = isDecision ? 'PR' : '決策'
  const existing = new Set(linksForEvent(events, source).map((link) =>
    isDecision ? link.prNumber : link.decisionId,
  ))
  const eligible = events.filter((candidate) =>
    isDecision
      ? candidate.type === 'pull_request' && candidate.number != null && !existing.has(candidate.number)
      : candidate.type === 'decision' && !existing.has(candidate.id),
  )
  const matches = eligible.filter((candidate) => matchesEventQuery(candidate, query))

  function close() {
    onClose()
    buttonRef.current?.focus()
  }

  function start() {
    if (!actor) {
      onNeedActor()
      return
    }
    setQuery('')
    setTargetId(null)
    setNotice('')
    onOpen()
  }

  return (
    <section className="link-picker" aria-label="搜尋並建立關聯">
      <button
        ref={buttonRef}
        type="button"
        className="button-secondary link-picker__toggle"
        aria-expanded={open}
        disabled={!isDecision && source.number == null}
        onClick={open ? close : start}
      >
        {open ? '關閉關聯選擇器' : `搜尋並連結${targetLabel}`}
      </button>
      {notice && <p className="link-picker__notice" role="status">{notice}</p>}
      {open && (targetId ? (
        <LinkComposer
          key={targetId}
          request={{
            decisionId: isDecision ? source.id : targetId,
            pullRequestId: isDecision ? targetId : source.id,
          }}
          events={events}
          actor={actor}
          placement="inline"
          onCancel={() => setTargetId(null)}
          onChanged={onChanged}
          onCreated={() => {
            close()
            setNotice('已建立關聯，等待另一位成員確認。')
          }}
        />
      ) : (
        <div
          className="link-picker__options"
          onKeyDown={(event) => {
            if (event.key === 'Escape' && !event.nativeEvent.isComposing) close()
          }}
        >
          <label className="link-picker__search">
            <span>搜尋要連結的{targetLabel}</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={isDecision ? '例如：#15 或 migration' : '決策標題、內容或作者'}
              autoFocus
            />
          </label>
          {matches.length ? (
            <ul className="link-picker__results" aria-label={`可連結的${targetLabel}`}>
              {matches.map((candidate) => (
                <li key={candidate.id}>
                  <button type="button" onClick={() => setTargetId(candidate.id)}>
                    <strong>{candidate.type === 'pull_request' && `#${candidate.number} `}{candidate.title}</strong>
                    <small>{candidate.author}{candidate.state === 'open' && ' · 未合併'}</small>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="link-picker__notice" role="status">
              {eligible.length ? '找不到符合搜尋的項目。' : `目前沒有其他可連結的${targetLabel}。`}
            </p>
          )}
        </div>
      ))}
    </section>
  )
}
