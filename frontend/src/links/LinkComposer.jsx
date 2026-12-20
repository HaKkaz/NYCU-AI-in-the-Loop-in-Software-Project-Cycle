import { useId, useLayoutEffect, useRef, useState } from 'react'
import { createLink } from '../api/links.js'
import { statusLabel } from './status.js'
import './links.css'

// Opens where a line between a decision and a PR was dropped. The drop itself
// does not create the link: the user confirms the pair first and can add an
// optional comment (see DECISIONS.md, 2026-11-29 "Dropping a decision opens a
// confirm step"). `style` places it on the board and `placement` says which
// side of the dot it is on, so the caret can point back at the dot.
export default function LinkComposer({
  request,
  events,
  actor,
  onCancel,
  onCreated,
  onChanged,
  placement = 'below',
  style,
}) {
  const [comment, setComment] = useState('')
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const titleId = useId()
  const sessionRef = useRef(null)

  // A cancelled composer can be replaced before its POST finishes. Give each
  // mounted pair a separate session, so only its own completion can close it.
  useLayoutEffect(() => {
    sessionRef.current = {}
    return () => { sessionRef.current = null }
  }, [request.decisionId, request.pullRequestId])

  const decision = events.find(
    (event) => event.type === 'decision' && event.id === request.decisionId,
  )
  const pullRequest = events.find(
    (event) => event.type === 'pull_request' && event.id === request.pullRequestId,
  )
  const existing = decision?.linkedPullRequests.find(
    (link) => pullRequest && link.prNumber === pullRequest.number,
  )
  const canSubmit = Boolean(decision && pullRequest && actor && !existing && !isSubmitting)

  async function handleSubmit(event) {
    event.preventDefault()
    if (!canSubmit) return

    const session = sessionRef.current

    setIsSubmitting(true)
    setError(null)
    try {
      const link = await createLink({
        decisionId: decision.id,
        prNumber: pullRequest.number,
        actor,
        comment,
      })
      // The server may have saved the link even if the form has since closed.
      // Always reload shared data. Only the submitted session can close its form.
      onChanged?.()
      if (sessionRef.current === session) onCreated(link)
    } catch (nextError) {
      if (sessionRef.current !== session) return
      setError(nextError.message || '建立關聯失敗，請再試一次。')
      setIsSubmitting(false)
    }
  }

  // Enter finishes the link, so the hand that drew the line never has to find a
  // button. Shift+Enter still breaks the line, and the Enter that commits an
  // input-method composition (for example Zhuyin) must not submit.
  function handleCommentKeyDown(event) {
    if (event.key !== 'Enter' || event.shiftKey) return
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    handleSubmit(event)
  }

  return (
    <div
      className="link-composer"
      role="dialog"
      aria-labelledby={titleId}
      data-placement={placement}
      style={style}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onCancel()
      }}
    >
      <form onSubmit={handleSubmit}>
        <h2 id={titleId}>建立關聯</h2>

        {!decision || !pullRequest ? (
          <p className="link-composer__error" role="alert">
            找不到這個決策或 PR，可能在同步後被移除了。請取消後重新選擇。
          </p>
        ) : (
          <>
            <div className="link-composer__pair">
              <div>
                <span className="link-composer__kind">決策</span>
                <strong>{decision.title}</strong>
              </div>
              <span className="link-composer__arrow" aria-hidden="true">
                →
              </span>
              <div>
                <span className="link-composer__kind">PR #{pullRequest.number}</span>
                <strong>{pullRequest.title}</strong>
              </div>
            </div>

            {existing ? (
              <p className="link-composer__notice" role="status">
                這組決策和 PR 已經有關聯（{statusLabel(existing.status)}）。要改連其他 PR，請先撤回原本的關聯。
              </p>
            ) : (
              <p className="link-composer__hint">
                以「{actor}」的身分建立。新的關聯會標示為「待確認」，要由另一位成員確認。
              </p>
            )}

            <label className="link-composer__field">
              <span>備註（選填）</span>
              <textarea
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                onKeyDown={handleCommentKeyDown}
                maxLength={1000}
                rows={2}
                placeholder="例如：這個 PR 實作了決策裡的 migration 部分"
                disabled={Boolean(existing)}
                autoFocus
              />
            </label>
          </>
        )}

        {error && (
          <p className="link-composer__error" role="alert">
            {error}
          </p>
        )}

        <div className="link-composer__actions">
          <span className="link-composer__keys">Enter 建立 · Esc 取消</span>
          <button type="button" className="button-secondary" onClick={onCancel}>
            取消
          </button>
          <button type="submit" className="button-primary" disabled={!canSubmit}>
            {isSubmitting ? '建立中…' : '建立關聯'}
          </button>
        </div>
      </form>
    </div>
  )
}
