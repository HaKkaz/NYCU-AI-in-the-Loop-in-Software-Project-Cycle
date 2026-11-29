import { useState } from 'react'
import { createLink } from '../api/links.js'
import { statusLabel } from './status.js'
import './links.css'

// Opens after a decision is dropped on a PR. The drop itself does not create
// the link: the user confirms the pair first and can add an optional comment
// (see DECISIONS.md, 2026-11-29 "Dropping a decision opens a confirm step").
export default function LinkComposer({ request, events, actor, onCancel, onCreated }) {
  const [comment, setComment] = useState('')
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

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

    setIsSubmitting(true)
    setError(null)
    try {
      const link = await createLink({
        decisionId: decision.id,
        prNumber: pullRequest.number,
        actor,
        comment,
      })
      onCreated(link)
    } catch (nextError) {
      setError(nextError.message || '建立關聯失敗，請再試一次。')
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="link-composer"
      role="dialog"
      aria-labelledby="link-composer-title"
      onKeyDown={(event) => {
        if (event.key === 'Escape') onCancel()
      }}
    >
      <form onSubmit={handleSubmit}>
        <h2 id="link-composer-title">建立關聯</h2>

        {!decision || !pullRequest ? (
          <p className="link-composer__error" role="alert">
            找不到這個決策或 PR，可能在同步後被移除了。請關閉後重新拖曳。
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
                maxLength={1000}
                rows={3}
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
