import { useCallback, useEffect, useRef, useState } from 'react'
import { getTimeline } from './timelineApi.js'

export const DEFAULT_POLL_INTERVAL = 5_000

export function useTimeline({ pollInterval = DEFAULT_POLL_INTERVAL } = {}) {
  const [timeline, setTimeline] = useState({ events: [], warnings: [] })
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState(null)
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null)
  const controllerRef = useRef(null)
  const hasLoadedRef = useRef(false)

  const loadTimeline = useCallback(async (refresh = false) => {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller

    if (hasLoadedRef.current) setIsRefreshing(true)
    else setIsLoading(true)

    try {
      const next = await getTimeline({ signal: controller.signal, refresh })
      if (controller.signal.aborted) return
      setTimeline(next)
      setError(null)
      setLastUpdatedAt(new Date())
      hasLoadedRef.current = true
    } catch (nextError) {
      if (!controller.signal.aborted) {
        setError(nextError.message || '無法載入時間軸。')
      }
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null
        setIsLoading(false)
        setIsRefreshing(false)
      }
    }
  }, [])

  useEffect(() => {
    loadTimeline()
    // A cold GitHub import can take longer than one poll. Let it finish.
    const intervalId = window.setInterval(() => {
      if (!controllerRef.current) loadTimeline()
    }, pollInterval)

    return () => {
      window.clearInterval(intervalId)
      controllerRef.current?.abort()
    }
  }, [loadTimeline, pollInterval])

  return {
    ...timeline,
    error,
    isLoading,
    isRefreshing,
    lastUpdatedAt,
    refresh: () => loadTimeline(true),
    reloadLinks: () => loadTimeline(),
  }
}

