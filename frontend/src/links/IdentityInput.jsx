import { useState } from 'react'
import './links.css'

export default function IdentityInput({ actor, onChange }) {
  const [isEditing, setIsEditing] = useState(!actor)
  const [draft, setDraft] = useState(actor)

  if (actor && !isEditing) {
    return (
      <div className="identity" title="名字只存在這個瀏覽器，不做驗證。">
        <span className="identity__label">目前身分</span>
        <strong className="identity__name">{actor}</strong>
        <button
          type="button"
          onClick={() => {
            setDraft(actor)
            setIsEditing(true)
          }}
        >
          更換
        </button>
      </div>
    )
  }

  function handleSubmit(event) {
    event.preventDefault()
    const name = draft.trim()
    if (!name) return
    onChange(name)
    setIsEditing(false)
  }

  return (
    <form className="identity identity--editing" onSubmit={handleSubmit}>
      <label className="identity__label" htmlFor="identity-name">
        你的名字
      </label>
      <input
        id="identity-name"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        maxLength={40}
        placeholder="例如：u7chi"
        autoComplete="nickname"
      />
      <button type="submit" disabled={!draft.trim()}>
        開始
      </button>
      {actor && (
        <button type="button" onClick={() => setIsEditing(false)}>
          取消
        </button>
      )}
    </form>
  )
}
