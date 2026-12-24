import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import EventCard from '../timeline/EventCard.jsx'
import LinkComposer from './LinkComposer.jsx'
import { activeLinks } from './linkSelectors.js'
import { statusLabel } from './status.js'
import './links.css'

const COLUMNS = [
  { type: 'pull_request', title: 'Pull requests', empty: '找不到 PR。請確認專案有開啟中或已合併的 PR，或清除搜尋條件。' },
  { type: 'decision', title: '決策', empty: '找不到決策。請清除搜尋條件，或檢查預設分支根目錄的 DECISIONS.md。' },
]

const LEGEND = ['confirmed', 'pending', 'disputed']

// Size of the composer popover. `height` is only a first guess: the real height
// is measured once it is on screen. `inset` is how far the dot sits from its edge.
const POPOVER = { width: 340, height: 310, gap: 20, inset: 40 }

const EMPTY_LAYOUT = { w: 0, h: 0, popover: 0, nodes: {} }
const NO_TARGETS = []
const NO_EDGES = { of: null, above: [], below: [], clipTop: 0, clipBottom: 0 }

function touches(link, id) {
  return link.decisionId === id || link.pullRequestId === id
}

// Where on screen a card of this board can be seen: inside every ancestor that
// scrolls or clips its content, inside the window, and below the sticky top bar.
// An edge hint sticks to the nearest of those ancestors. `clipTop` and
// `clipBottom` are how much of that ancestor is itself out of sight, so the
// hint can stay clear of the hidden part.
function viewOf(board) {
  let top = document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0
  let bottom = window.innerHeight
  let port = null
  for (let element = board.parentElement; element; element = element.parentElement) {
    const { overflowY } = getComputedStyle(element)
    if (!overflowY || overflowY === 'visible') continue
    const box = element.getBoundingClientRect()
    port ??= box
    top = Math.max(top, box.top)
    bottom = Math.min(bottom, box.bottom)
  }
  port ??= { top: 0, bottom: window.innerHeight }
  return {
    top,
    bottom,
    clipTop: Math.round(Math.max(0, top - port.top)),
    clipBottom: Math.round(Math.max(0, port.bottom - bottom)),
  }
}

function curve(from, to) {
  const mid = (from.x + to.x) / 2
  return `M${from.x} ${from.y} C${mid} ${from.y} ${mid} ${to.y} ${to.x} ${to.y}`
}

// The composer opens beside the dot the line was dropped on and over that dot's
// own column, so the card the line came from stays in view.
function popoverPosition(layout, anchorId, anchorType) {
  const anchor = layout.nodes[anchorId]
  if (!anchor) return {}

  const width = Math.min(POPOVER.width, layout.w || POPOVER.width)
  const height = layout.popover || POPOVER.height
  const wanted =
    anchorType === 'decision' ? anchor.x - POPOVER.inset : anchor.x + POPOVER.inset - width
  const left = Math.max(0, Math.min(wanted, layout.w - width))
  const roomBelow = layout.h - anchor.y - POPOVER.gap
  const roomAbove = anchor.y - POPOVER.gap
  const below = roomBelow >= height || roomBelow >= roomAbove

  return {
    placement: below ? 'below' : 'above',
    style: {
      left,
      width,
      '--caret-x': `${anchor.x - left}px`,
      ...(below
        ? { top: anchor.y + POPOVER.gap }
        : { bottom: layout.h - anchor.y + POPOVER.gap }),
    },
  }
}

function hintText({ canLink, actor, drag, draft, notice }) {
  if (!canLink) return '點一張卡片，可從詳細資料搜尋並建立關聯，或切回「全部」拉線。'
  if (!actor) return '先在頁面上方輸入你的名字，才能拉線建立關聯。'
  if (drag) {
    return drag.hoverId
      ? '放開就會連上。'
      : '拉到另一邊用虛線框起來的卡片上。已經連上的不會再框起來。'
  }
  if (draft) return '線已經拉好了：在跳出的小視窗按 Enter 就完成，不想連就按 Esc。'
  return (
    notice ??
    '點一張卡片可以看原文和關聯狀態。從卡片邊上的圓點按住，拉一條線到另一邊的圓點，就能建立關聯。'
  )
}

// The previewed card's links that end on a card scrolled out of sight, at the
// edge of the column the lines leave by. The status is spelled out (§11).
// A visual aid only, so it is hidden from assistive technology: the detail
// panel lists the same links.
function EdgeHint({ edge, targets, clip, byId }) {
  if (targets.length === 0) return null
  // Decision titles are long and get a line each; PR numbers share one line.
  const stacked = byId.get(targets[0].id).type === 'decision'
  return (
    <div className="link-edge" data-edge={edge} style={{ '--clip': `${clip}px` }} aria-hidden="true">
      <p className="link-edge__hint" data-stacked={stacked || undefined}>
        <strong>
          {edge === 'above' ? '↑ 上方' : '↓ 下方'}還有 {targets.length} 個
        </strong>
        {targets.map((target) => {
          const event = byId.get(target.id)
          return (
            <span className="link-edge__item" key={target.id}>
              <span className="link-edge__name">
                {event.type === 'pull_request' ? `#${event.number}` : event.title}
              </span>
              <span className={`link-badge link-badge--${target.status}`}>
                {statusLabel(target.status)}
              </span>
            </span>
          )
        })}
      </p>
    </div>
  )
}

// F4 — pull requests on the left, decisions on the right. A link is made by
// pulling a line from the dot on one card to a card on the other side.
// Drag and composer state are keyed by event id, so the 5-second poll re-renders
// the board without cancelling a line or clearing a comment (F10).
export default function LinkBoard({
  events,
  allEvents = events,
  filter = 'all',
  selectedId,
  onSelect,
  onOpenDetail,
  pickerOpen = false,
  actor,
  onChanged,
  onNeedActor,
}) {
  const boardRef = useRef(null)
  const [layout, setLayout] = useState(EMPTY_LAYOUT)
  const [drag, setDrag] = useState(null)
  const [draft, setDraft] = useState(null)
  const [notice, setNotice] = useState(null)
  // The card under the pointer, and the card reached with Tab.
  const [hoverId, setHoverId] = useState(null)
  const [focusId, setFocusId] = useState(null)
  const [edges, setEdges] = useState(NO_EDGES)

  useEffect(() => {
    if (pickerOpen) {
      setDrag(null)
      setDraft(null)
      setNotice(null)
    }
  }, [pickerOpen])

  const columns = COLUMNS.filter((column) => filter === 'all' || filter === column.type)
  const canLink = columns.length === COLUMNS.length
  const hasBoard = events.length > 0
  const byId = useMemo(() => new Map(allEvents.map((event) => [event.id, event])), [allEvents])
  const links = useMemo(() => activeLinks(allEvents), [allEvents])
  const linkBetween = useCallback(
    (a, b) =>
      links.find(
        (link) =>
          (link.decisionId === a && link.pullRequestId === b) ||
          (link.decisionId === b && link.pullRequestId === a),
      ),
    [links],
  )

  const measure = useCallback(() => {
    const board = boardRef.current
    if (!board) return
    const box = board.getBoundingClientRect()
    const nodes = {}
    for (const dot of board.querySelectorAll('[data-link-dot]')) {
      const rect = dot.getBoundingClientRect()
      nodes[dot.dataset.linkDot] = {
        x: Math.round(rect.left + rect.width / 2 - box.left),
        y: Math.round(rect.top + rect.height / 2 - box.top),
      }
    }
    const next = {
      w: Math.round(box.width),
      h: Math.round(box.height),
      popover: board.querySelector('.link-composer')?.offsetHeight ?? 0,
      nodes,
    }
    setLayout((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next))
  }, [])

  // Card heights depend on the data, the filters and the window width, so the
  // dots are measured after every render; an unchanged result re-renders nothing.
  useLayoutEffect(measure)

  // Text can also reflow with no render at all, for example when a web font loads.
  useEffect(() => {
    const board = boardRef.current
    if (!board || typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(measure)
    observer.observe(board)
    for (const list of board.querySelectorAll('.link-column__list')) observer.observe(list)
    return () => observer.disconnect()
  }, [measure, hasBoard, filter])

  // F2 — pointing at a card, or reaching it with Tab, previews its links without
  // opening the detail panel. Not while a line is being pulled or confirmed:
  // the board is then showing where that line can go.
  const peekId = drag || draft || !canLink ? null : (hoverId ?? focusId)
  const spotTargets = useMemo(() => {
    if (!peekId || !layout.nodes[peekId]) return NO_TARGETS
    const targets = links
      .filter((link) => touches(link, peekId))
      .map((link) => ({
        id: link.decisionId === peekId ? link.pullRequestId : link.decisionId,
        status: link.status,
      }))
      .filter((target) => layout.nodes[target.id])
      .sort((a, b) => layout.nodes[a.id].y - layout.nodes[b.id].y)
    return targets.length > 0 ? targets : NO_TARGETS
  }, [links, peekId, layout.nodes])
  // A card with no link on the board has nothing to preview and changes nothing.
  const spotId = spotTargets.length > 0 ? peekId : null

  // Which of the previewed links end above or below the part of the board that
  // is on screen. `layout.nodes` holds each dot's place on the board, so one
  // scroll costs one look at where the board is.
  const measureEdges = useCallback(() => {
    const board = boardRef.current
    let next = NO_EDGES
    if (board && spotId) {
      const view = viewOf(board)
      const boardTop = board.getBoundingClientRect().top
      const idsWhere = (isOut) =>
        spotTargets
          .filter((target) => isOut(boardTop + layout.nodes[target.id].y))
          .map((target) => target.id)
      next = {
        of: spotId,
        above: idsWhere((y) => y < view.top),
        below: idsWhere((y) => y > view.bottom),
        clipTop: view.clipTop,
        clipBottom: view.clipBottom,
      }
    }
    setEdges((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next))
  }, [spotId, spotTargets, layout.nodes])

  useLayoutEffect(measureEdges, [measureEdges])

  useEffect(() => {
    if (!spotId) return undefined
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measureEdges)
    }
    // Captured, because the board scrolls inside its pane and scroll events do not bubble.
    window.addEventListener('scroll', update, { capture: true, passive: true })
    window.addEventListener('resize', update)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', update, { capture: true })
      window.removeEventListener('resize', update)
    }
  }, [measureEdges, spotId])

  const dragFromId = drag?.fromId ?? null

  // The card under the pointer, if a line from the dragged card may end there.
  const targetAt = useCallback(
    (pointer) => {
      const from = byId.get(dragFromId)
      const node = document
        .elementFromPoint?.(pointer.clientX, pointer.clientY)
        ?.closest('[data-link-node]')
      const target = node ? byId.get(node.dataset.linkNode) : null
      if (!from || !target || target.type === from.type) return null
      return linkBetween(from.id, target.id) ? null : target
    },
    [byId, dragFromId, linkBetween],
  )

  useEffect(() => {
    if (!dragFromId) return undefined

    const move = (pointer) => {
      const box = boardRef.current?.getBoundingClientRect()
      if (!box) return
      const hoverId = targetAt(pointer)?.id ?? null
      setDrag(
        (current) =>
          current && {
            ...current,
            x: pointer.clientX - box.left,
            y: pointer.clientY - box.top,
            hoverId,
          },
      )
    }
    const end = (pointer) => {
      const from = byId.get(dragFromId)
      const target = pointer.type === 'pointerup' ? targetAt(pointer) : null
      setDrag(null)
      if (!target) return
      const decision = from.type === 'decision' ? from : target
      const pullRequest = from.type === 'decision' ? target : from
      setDraft({ decisionId: decision.id, pullRequestId: pullRequest.id, anchorId: target.id })
    }

    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
    }
  }, [byId, dragFromId, targetAt])

  if (!hasBoard) {
    return (
      <div className="empty-state" role="status">
        <div className="empty-state__mark">0</div>
        <h2>找不到符合的項目</h2>
        <p>請清除篩選條件，或確認指定專案有 PR 和 DECISIONS.md。</p>
      </div>
    )
  }

  function select(id) {
    setDraft(null)
    setNotice(null)
    onSelect(id)
  }

  // Only a click on the card asks for its details. Pulling a line selects the
  // card too, but must not open a panel that would resize the board mid-drag.
  function openCard(id) {
    select(id)
    onOpenDetail?.(id)
  }

  function startLine(event, pointer) {
    if (pointer.button > 0) return
    pointer.preventDefault()
    if (!actor) {
      onNeedActor?.()
      return
    }
    const box = boardRef.current.getBoundingClientRect()
    select(event.id)
    setDrag({
      fromId: event.id,
      x: pointer.clientX - box.left,
      y: pointer.clientY - box.top,
      hoverId: null,
    })
  }

  // The previewed card takes the place of the selected one while it is previewed.
  const litId = spotId ?? selectedId
  const lit = byId.get(litId)
  const dragFrom = byId.get(dragFromId)
  const hintsFor = (column, edge) =>
    spotId && edges.of === spotId && lit.type !== column.type
      ? spotTargets.filter((target) => edges[edge].includes(target.id))
      : NO_TARGETS

  function dropState(event) {
    if (draft && (draft.decisionId === event.id || draft.pullRequestId === event.id)) return 'hover'
    if (!dragFrom || dragFrom.type === event.type || linkBetween(dragFrom.id, event.id)) {
      return undefined
    }
    return drag.hoverId === event.id ? 'hover' : 'ok'
  }

  const drawn = links
    .map((link) => ({
      ...link,
      from: layout.nodes[link.pullRequestId],
      to: layout.nodes[link.decisionId],
      hot: touches(link, litId),
    }))
    .filter((link) => link.from && link.to)
    // Paint the lit card's links last so they sit on top of the others.
    .sort((a, b) => Number(a.hot) - Number(b.hot))

  const dragStart = drag && layout.nodes[drag.fromId]
  const dragEnd = drag && ((drag.hoverId && layout.nodes[drag.hoverId]) || drag)
  const draftFrom = draft && layout.nodes[draft.pullRequestId]
  const draftTo = draft && layout.nodes[draft.decisionId]

  return (
    <div className="link-board-shell">
      <div className="link-board__bar">
        <p className="link-hint" aria-live="polite">
          {hintText({ canLink, actor, drag, draft, notice })}
        </p>
        {canLink && (
          <ul className="link-legend" aria-label="線條樣式代表的狀態">
            {LEGEND.map((status) => (
              <li key={status}>
                <svg width="30" height="6" aria-hidden="true">
                  <path className={`link-line link-line--hot link-line--${status}`} d="M2 3H28" />
                </svg>
                {statusLabel(status)}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={`link-board${canLink ? '' : ' link-board--single'}`} ref={boardRef}>
        {columns.map((column) => {
          const items = events.filter((event) => event.type === column.type)
          return (
            <div className="link-column" key={column.type}>
              <EdgeHint
                edge="above"
                targets={hintsFor(column, 'above')}
                clip={edges.clipTop}
                byId={byId}
              />
              <h3 className="link-column__title">{column.title}</h3>
              {items.length === 0 ? (
                <p className="link-column__empty">{column.empty}</p>
              ) : (
                <ol
                  className="link-column__list"
                  aria-label={column.title}
                  // Left on the list, not on the card, so the preview does not
                  // blink off and on as the pointer crosses the gap between two cards.
                  onPointerLeave={() => setHoverId(null)}
                >
                  {items.map((event) => {
                    const isDecision = event.type === 'decision'
                    const count = isDecision
                      ? event.linkedPullRequests.length
                      : links.filter((link) => link.pullRequestId === event.id).length
                    const toLit =
                      lit && lit.type !== event.type ? linkBetween(lit.id, event.id) : null
                    const linkable = canLink && (isDecision || event.number != null)
                    const spot = !spotId
                      ? undefined
                      : event.id === spotId
                        ? 'self'
                        : toLit
                          ? 'linked'
                          : 'dim'

                    return (
                      <li
                        className={`link-node link-node--${event.type}`}
                        data-link-node={event.id}
                        data-drop={dropState(event)}
                        data-spot={spot}
                        key={event.id}
                        // A finger has no hover: it would preview on touch and stay.
                        onPointerEnter={(pointer) => {
                          if (pointer.pointerType !== 'touch') setHoverId(event.id)
                        }}
                        // A click focuses the card too, but only Tab should preview:
                        // the preview would otherwise outlast the pointer leaving.
                        onFocus={(focus) => {
                          if (focus.target.matches(':focus-visible')) setFocusId(event.id)
                        }}
                        onBlur={() => setFocusId(null)}
                      >
                        <EventCard
                          event={event}
                          isSelected={event.id === selectedId}
                          onSelect={openCard}
                        >
                          {count > 0 && (
                            <span className="link-count">
                              {count} linked {isDecision ? 'PR' : 'decision'}
                              {count === 1 ? '' : 's'}
                            </span>
                          )}
                          {toLit ? (
                            <span className={`link-badge link-badge--${toLit.status}`}>
                              {statusLabel(toLit.status)}
                            </span>
                          ) : (
                            // Room for that badge, so a card keeps its height
                            // when the preview adds and removes it.
                            canLink &&
                            count > 0 && (
                              <span className="link-badge link-badge--reserve" aria-hidden="true" />
                            )
                          )}
                        </EventCard>
                        {linkable && (
                          <span
                            className="link-dot"
                            data-link-dot={event.id}
                            data-linked={count > 0}
                            data-disabled={actor ? undefined : true}
                            title={
                              actor ? '按住，拉一條線到另一邊的圓點' : '先在頁面上方輸入你的名字'
                            }
                            aria-hidden="true"
                            onPointerDown={(pointer) => startLine(event, pointer)}
                          />
                        )}
                      </li>
                    )
                  })}
                </ol>
              )}
              <EdgeHint
                edge="below"
                targets={hintsFor(column, 'below')}
                clip={edges.clipBottom}
                byId={byId}
              />
            </div>
          )
        })}

        {canLink && (
          <svg className="link-lines" aria-hidden="true">
            {drawn.map((link) => (
              <path
                className={`link-line link-line--${link.status}${
                  link.hot ? ' link-line--hot' : spotId ? ' link-line--dim' : ''
                }`}
                data-link-line={link.id}
                d={curve(link.from, link.to)}
                key={link.id}
              />
            ))}
            {draftFrom && draftTo && (
              <path className="link-line link-line--draft" d={curve(draftFrom, draftTo)} />
            )}
            {dragStart && (
              <>
                <path
                  className="link-line link-line--drag"
                  data-snapped={Boolean(drag.hoverId)}
                  d={curve(dragStart, dragEnd)}
                />
                <circle className="link-lines__tip" cx={dragEnd.x} cy={dragEnd.y} r="6" />
              </>
            )}
          </svg>
        )}

        {draft && (
          <LinkComposer
            key={`${draft.decisionId}->${draft.pullRequestId}`}
            request={draft}
            events={allEvents}
            actor={actor}
            {...popoverPosition(layout, draft.anchorId, byId.get(draft.anchorId)?.type)}
            onCancel={() => setDraft(null)}
            onChanged={onChanged}
            onCreated={() => {
              const decision = byId.get(draft.decisionId)
              const pullRequest = byId.get(draft.pullRequestId)
              setDraft(null)
              setNotice(
                `已連上 PR #${pullRequest.number} 和「${decision.title}」。現在是待確認，要由另一位成員確認。`,
              )
            }}
          />
        )}
      </div>
    </div>
  )
}
