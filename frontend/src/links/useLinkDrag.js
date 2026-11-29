import { useCallback, useState } from 'react'

// F4 — drag a decision node onto a pull request node.
// A custom MIME type keeps ordinary text drags (for example a selected title)
// from being treated as a link request.
export const DECISION_DRAG_TYPE = 'application/x-project-trace-decision'

function carriesDecision(dataTransfer) {
  return Array.from(dataTransfer?.types ?? []).includes(DECISION_DRAG_TYPE)
}

export function useLinkDrag({ enabled, onLinkRequest }) {
  const [draggingId, setDraggingId] = useState(null)
  const [dropTargetId, setDropTargetId] = useState(null)

  const reset = useCallback(() => {
    setDraggingId(null)
    setDropTargetId(null)
  }, [])

  // Returns extra props for one timeline <li>. Timeline nodes are keyed by a
  // stable id, so the 5-second poll re-renders them without cancelling a drag (F10).
  const getItemProps = useCallback(
    (event) => {
      if (!enabled) return {}

      if (event.type === 'decision') {
        return {
          draggable: true,
          'data-drag-state': draggingId === event.id ? 'source' : undefined,
          onDragStart: (dragEvent) => {
            dragEvent.dataTransfer.setData(DECISION_DRAG_TYPE, event.id)
            dragEvent.dataTransfer.setData('text/plain', event.title)
            dragEvent.dataTransfer.effectAllowed = 'link'
            setDraggingId(event.id)
          },
          onDragEnd: reset,
        }
      }

      if (event.type === 'pull_request' && event.number != null) {
        return {
          'data-drag-state': dropTargetId === event.id ? 'target' : undefined,
          onDragOver: (dragEvent) => {
            if (!carriesDecision(dragEvent.dataTransfer)) return
            dragEvent.preventDefault()
            dragEvent.dataTransfer.dropEffect = 'link'
            if (dropTargetId !== event.id) setDropTargetId(event.id)
          },
          onDragLeave: (dragEvent) => {
            if (dragEvent.currentTarget.contains(dragEvent.relatedTarget)) return
            setDropTargetId((current) => (current === event.id ? null : current))
          },
          onDrop: (dragEvent) => {
            const decisionId = dragEvent.dataTransfer.getData(DECISION_DRAG_TYPE)
            if (!decisionId) return
            dragEvent.preventDefault()
            reset()
            onLinkRequest({ decisionId, pullRequestId: event.id })
          },
        }
      }

      return {}
    },
    [draggingId, dropTargetId, enabled, onLinkRequest, reset],
  )

  return { getItemProps, isDragging: draggingId !== null }
}
