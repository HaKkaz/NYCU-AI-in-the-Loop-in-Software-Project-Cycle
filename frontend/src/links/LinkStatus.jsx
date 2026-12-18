import { useState } from 'react'
import { updateLink } from '../api/links.js'
import { linksForEvent, summarizeStatuses } from './linkSelectors.js'
import {
  ACTION_LABELS,
  EVENT_LABELS,
  SUBMIT_LABELS,
  availableActions,
  requiresComment,
} from './permissions.js'
import { statusLabel } from './status.js'
import './links.css'

function formatTime(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat('zh-TW', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

function LinkTarget({ link, viewType }) {
  if (viewType === 'pull_request') {
    return (
      <span className="link-item__target">
        <span className="link-item__kind">決策</span>
        {link.decisionTitle}
      </span>
    )
  }

  const label = `#${link.prNumber} ${link.title}`
  return (
    <span className="link-item__target">
      <span className="link-item__kind">PR</span>
      {link.url ? (
        <a href={link.url} target="_blank" rel="noreferrer">
          {label}
        </a>
      ) : (
        label
      )}
    </span>
  )
}

// One link. Its comment draft lives here, keyed by link id in the parent, so
// the 5-second poll re-renders it without clearing what the user typed (F10).
function LinkItem({ link, viewType, actor, onChanged }) {
  const [openAction, setOpenAction] = useState(null)
  const [comment, setComment] = useState('')
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const actions = availableActions(link, actor)
  const stillAllowed = openAction ? actions.includes(openAction) : false
  const commentMissing = openAction ? requiresComment(openAction) && !comment.trim() : false
  const commentId = `link-${link.id}-comment`

  function close() {
    setOpenAction(null)
    setError(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!openAction || !stillAllowed || commentMissing || isSubmitting) return

    setIsSubmitting(true)
    setError(null)
    try {
      await updateLink(link.id, { action: openAction, actor, comment })
      setComment('')
      setOpenAction(null)
      setIsSubmitting(false)
      onChanged()
    } catch (nextError) {
      setError(nextError.message || '操作失敗，請再試一次。')
      setIsSubmitting(false)
    }
  }

  return (
    <li className="link-item">
      <div className="link-item__header">
        <div>
          <LinkTarget link={link} viewType={viewType} />
          {link.createdBy && <span className="link-item__meta">由 {link.createdBy} 建立</span>}
        </div>
        <span className={`link-badge link-badge--${link.status}`}>{statusLabel(link.status)}</span>
      </div>

      {link.events.length > 0 && (
        <ol className="link-history" aria-label="歷程">
          {link.events.map((entry) => (
            <li key={entry.id ?? `${entry.action}-${entry.at}`}>
              <span>
                <strong>{entry.actor}</strong> {EVENT_LABELS[entry.action] ?? entry.action}
              </span>
              <time dateTime={entry.at}>{formatTime(entry.at)}</time>
              {entry.comment && <p className="link-history__comment">{entry.comment}</p>}
            </li>
          ))}
        </ol>
      )}

      {!openAction && link.status === 'confirmed' && actor === link.createdBy && (
        <p className="link-item__note">如需撤回已確認的關聯，請先提出疑問並說明原因。</p>
      )}
      {!openAction && actions.length > 0 && (
        <div className="link-item__actions">
          {actions.map((action) => (
            <button
              type="button"
              className={action === 'confirm' ? 'button-primary' : 'button-secondary'}
              key={action}
              onClick={() => {
                setOpenAction(action)
                setError(null)
              }}
            >
              {ACTION_LABELS[action]}
            </button>
          ))}
        </div>
      )}

      {openAction && (
        <form className="link-item__form" onSubmit={handleSubmit}>
          <label htmlFor={commentId}>
            {requiresComment(openAction) ? '留言（必填）' : '留言（選填）'}
          </label>
          <textarea
            id={commentId}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            rows={3}
            maxLength={1000}
            placeholder={
              openAction === 'dispute'
                ? '說明哪裡有問題，例如：實作其實在 #5'
                : openAction === 'respond'
                  ? '回覆對方的疑問'
                  : ''
            }
            autoFocus
          />
          {openAction === 'withdraw' && (
            <p className="link-item__note">
              撤回會從時間軸移除這條關聯，並保留操作歷程。連錯 PR 時可以重新建立關聯。
            </p>
          )}
          {!stillAllowed && (
            <p className="link-item__note" role="status">
              這條關聯剛被其他人更新，這個操作已經不適用。留言內容先保留在這裡。
            </p>
          )}
          <div className="link-item__actions">
            <button type="button" className="button-secondary" onClick={close}>
              取消
            </button>
            <button
              type="submit"
              className="button-primary"
              disabled={!stillAllowed || commentMissing || isSubmitting}
            >
              {isSubmitting ? '送出中…' : SUBMIT_LABELS[openAction]}
            </button>
          </div>
        </form>
      )}

      {error && (
        <p className="link-status__error" role="alert">
          {error}
        </p>
      )}
    </li>
  )
}

export default function LinkStatus({ event, events, actor, onChanged }) {
  if (!event) return null

  const links = linksForEvent(events, event)
  const summary = summarizeStatuses(links)

  return (
    <section className="link-status" aria-labelledby="link-status-title">
      <div className="link-status__heading">
        <h3 id="link-status-title">關聯狀態</h3>
        {summary && <span>{summary}</span>}
      </div>

      {!actor && links.length > 0 && (
        <p className="link-status__hint">在頁面上方輸入你的名字後，才能確認或提出疑問。</p>
      )}

      {links.length === 0 ? (
        <p className="link-status__empty">
          {event.type === 'decision'
            ? '這個決策還沒有連到任何 PR。從詳細資料搜尋並連結 PR，或從卡片邊上的圓點拉一條線到相關的 PR。'
            : '還沒有決策連到這個 PR。從詳細資料搜尋並連結決策，或從卡片邊上的圓點拉一條線到相關的決策。'}
        </p>
      ) : (
        <ul className="link-list">
          {links.map((link) => (
            <LinkItem
              key={link.id}
              link={link}
              viewType={event.type}
              actor={actor}
              onChanged={onChanged}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
