import { useCallback, useState } from 'react'

// F11 — the name is kept in this browser only and is not verified (spec §14).
export const ACTOR_STORAGE_KEY = 'project-trace.actor'

export function readStoredActor() {
  try {
    return window.localStorage.getItem(ACTOR_STORAGE_KEY)?.trim() ?? ''
  } catch {
    return ''
  }
}

function writeStoredActor(name) {
  try {
    if (name) window.localStorage.setItem(ACTOR_STORAGE_KEY, name)
    else window.localStorage.removeItem(ACTOR_STORAGE_KEY)
  } catch {
    // Private browsing can block storage; the name still works for this visit.
  }
}

export function useActor() {
  const [actor, setActorState] = useState(readStoredActor)

  const setActor = useCallback((name) => {
    const trimmed = typeof name === 'string' ? name.trim() : ''
    writeStoredActor(trimmed)
    setActorState(trimmed)
  }, [])

  return [actor, setActor]
}
