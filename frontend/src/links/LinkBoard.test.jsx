import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import LinkBoard from './LinkBoard.jsx'

const DECISION_ID = '2026-11-29-database-uses-sqlite'

function buildEvents(linkedPullRequests = []) {
  return [
    {
      id: 'pr:22',
      number: 22,
      type: 'pull_request',
      title: 'Add the link store',
      summary: '',
      occurredAt: '2026-11-29T13:52:50Z',
      author: 'HaKkaz',
      linkedPullRequests: [],
    },
    {
      id: 'pr:15',
      number: 15,
      type: 'pull_request',
      title: 'Add versioned SQLite migrations',
      summary: 'Adds the link tables.',
      occurredAt: '2026-11-29T05:40:00Z',
      author: 'iris2617',
      linkedPullRequests: [],
    },
    {
      id: DECISION_ID,
      type: 'decision',
      title: 'Database uses SQLite',
      summary: '',
      occurredAt: '2026-11-29T00:00:00Z',
      author: 'HaKkaz',
      linkedPullRequests,
    },
  ]
}

function renderBoard(props = {}) {
  const events = props.events ?? buildEvents()
  return render(
    <LinkBoard
      events={events}
      selectedId={null}
      onSelect={() => {}}
      actor="Sam"
      onChanged={() => {}}
      {...props}
    />,
  )
}

function nodeFor(title) {
  return screen.getByRole('button', { name: new RegExp(title, 'i') }).closest('li')
}

function dotOf(title) {
  return nodeFor(title).querySelector('.link-dot')
}

// jsdom has no layout, so the card under the pointer is supplied by the test.
function pullLine(fromTitle, toTitle) {
  document.elementFromPoint = () => (toTitle ? nodeFor(toTitle) : null)
  fireEvent.pointerDown(dotOf(fromTitle), { button: 0 })
  fireEvent.pointerMove(window)
}

describe('LinkBoard (F4)', () => {
  beforeEach(() => vi.stubGlobal('fetch', vi.fn()))
  afterEach(() => {
    vi.unstubAllGlobals()
    delete document.elementFromPoint
  })

  it('lists pull requests and decisions side by side and reports selection', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const onOpenDetail = vi.fn()
    renderBoard({ onSelect, onOpenDetail })

    const pullRequests = within(screen.getByRole('list', { name: 'Pull requests' }))
    expect(pullRequests.getAllByRole('listitem')).toHaveLength(2)
    expect(pullRequests.getByText('Adds the link tables.')).toBeInTheDocument()
    const decisions = within(screen.getByRole('list', { name: '決策' }))
    expect(decisions.getAllByRole('listitem')).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: /database uses sqlite/i }))
    expect(onSelect).toHaveBeenCalledWith(DECISION_ID)
    expect(onOpenDetail).toHaveBeenCalledWith(DECISION_ID)
  })

  it('shows an empty state when filters match nothing', () => {
    renderBoard({ events: [], allEvents: buildEvents() })

    expect(screen.getByRole('status')).toHaveTextContent('找不到符合的項目')
  })

  it('creates a link when a line is pulled from a decision to a PR', async () => {
    const user = userEvent.setup()
    const onChanged = vi.fn()
    const onSelect = vi.fn()
    const onOpenDetail = vi.fn()
    fetch.mockResolvedValueOnce({
      ok: true,
      status: 201,
      json: () => Promise.resolve({ id: 9, status: 'pending' }),
    })
    renderBoard({ onChanged, onSelect, onOpenDetail })

    pullLine('Database uses SQLite', 'Add versioned SQLite migrations')
    expect(onSelect).toHaveBeenCalledWith(DECISION_ID)
    // The detail panel would resize the board under the line being pulled.
    expect(onOpenDetail).not.toHaveBeenCalled()
    expect(nodeFor('Add versioned SQLite migrations')).toHaveAttribute('data-drop', 'hover')
    expect(nodeFor('Add the link store')).toHaveAttribute('data-drop', 'ok')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    fireEvent.pointerUp(window)
    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getByText('Database uses SQLite')).toBeInTheDocument()
    expect(dialog.getByText('PR #15')).toBeInTheDocument()
    expect(dialog.getByLabelText('備註（選填）')).toHaveFocus()

    await user.keyboard('migration{Enter}')
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({
      decision_id: DECISION_ID,
      pr_number: 15,
      actor: 'Sam',
      comment: 'migration',
    })
    expect(onChanged).toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByText(/已連上 PR #15 和「Database uses SQLite」/)).toBeInTheDocument()
  })

  it('works in the other direction, from a PR to a decision', () => {
    renderBoard()

    pullLine('Add the link store', 'Database uses SQLite')
    fireEvent.pointerUp(window)

    expect(within(screen.getByRole('dialog')).getByText('PR #22')).toBeInTheDocument()
  })

  it('drops the line when it is released away from a card on the other side', () => {
    renderBoard()

    pullLine('Database uses SQLite', null)
    fireEvent.pointerUp(window)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    // Two pull requests cannot be linked to each other.
    pullLine('Add the link store', 'Add versioned SQLite migrations')
    expect(nodeFor('Add versioned SQLite migrations')).not.toHaveAttribute('data-drop')
    fireEvent.pointerUp(window)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('draws an existing link and refuses a second one for the same pair', () => {
    const events = buildEvents([{ id: '3', prNumber: 15, status: 'pending' }])
    const { container } = renderBoard({ events, selectedId: 'pr:15' })

    const line = container.querySelector('[data-link-line="3"]')
    expect(line).toHaveClass('link-line--pending', 'link-line--hot')
    // The card on the other side of the selected card says what state the link is in.
    expect(within(nodeFor('Database uses SQLite')).getByText('待確認')).toBeInTheDocument()
    expect(within(nodeFor('Add versioned SQLite migrations')).getByText('1 linked decision')).toBeInTheDocument()

    pullLine('Database uses SQLite', 'Add versioned SQLite migrations')
    expect(nodeFor('Add versioned SQLite migrations')).not.toHaveAttribute('data-drop')
    expect(nodeFor('Add the link store')).toHaveAttribute('data-drop', 'ok')
    fireEvent.pointerUp(window)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('asks for a name instead of starting a line when nobody is signed in', () => {
    const onNeedActor = vi.fn()
    const onSelect = vi.fn()
    renderBoard({ actor: '', onNeedActor, onSelect })

    pullLine('Database uses SQLite', 'Add versioned SQLite migrations')
    fireEvent.pointerUp(window)

    expect(onNeedActor).toHaveBeenCalled()
    expect(onSelect).not.toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByText(/先在頁面上方輸入你的名字/)).toBeInTheDocument()
  })

  it('closes the composer without creating anything when another card is selected', async () => {
    const user = userEvent.setup()
    renderBoard()

    pullLine('Database uses SQLite', 'Add versioned SQLite migrations')
    fireEvent.pointerUp(window)
    await user.click(screen.getByRole('button', { name: /add the link store/i }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('dismisses an unfinished line composer when the detail picker opens', () => {
    const events = buildEvents()
    const props = { events, selectedId: DECISION_ID, actor: 'Sam', onSelect: vi.fn(), onChanged: vi.fn() }
    const { rerender } = render(<LinkBoard {...props} />)

    pullLine('Database uses SQLite', 'Add versioned SQLite migrations')
    fireEvent.pointerUp(window)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    rerender(<LinkBoard {...props} pickerOpen />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('refreshes links without closing a newer line composer after an older submission completes', async () => {
    const user = userEvent.setup()
    const onChanged = vi.fn()
    let finishFirstRequest
    fetch.mockReturnValueOnce(new Promise(resolve => { finishFirstRequest = resolve }))
    renderBoard({ onChanged })

    pullLine('Database uses SQLite', 'Add versioned SQLite migrations')
    fireEvent.pointerUp(window)
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: '建立關聯' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: '取消' }))

    pullLine('Database uses SQLite', 'Add the link store')
    fireEvent.pointerUp(window)
    await user.type(screen.getByLabelText('備註（選填）'), 'Second comment')
    await act(async () => finishFirstRequest({
      ok: true, status: 201,
      json: () => Promise.resolve({ id: 9, status: 'pending' }),
    }))

    expect(onChanged).toHaveBeenCalledOnce()
    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getByText('PR #22')).toBeInTheDocument()
    expect(dialog.getByLabelText('備註（選填）')).toHaveValue('Second comment')
  })

  it('shows one list and no dots when a type filter hides the other side', () => {
    const events = buildEvents()
    const { container } = renderBoard({
      events: events.filter((event) => event.type === 'decision'),
      allEvents: events,
      filter: 'decision',
    })

    expect(screen.queryByRole('list', { name: 'Pull requests' })).not.toBeInTheDocument()
    expect(screen.getByRole('list', { name: '決策' })).toBeInTheDocument()
    expect(container.querySelector('.link-dot')).toBeNull()
  })
})

// Two decisions and two pull requests, joined one to one:
// 「Database uses SQLite」 to #15 (pending) and 「CI must pass」 to #22 (confirmed).
function buildLinkedEvents() {
  return [
    ...buildEvents([{ id: '3', prNumber: 15, status: 'pending' }]),
    {
      id: 'ci-must-pass',
      type: 'decision',
      title: 'CI must pass',
      summary: '',
      occurredAt: '2026-11-28T00:00:00Z',
      author: 'u7chi',
      linkedPullRequests: [{ id: '4', prNumber: 22, status: 'confirmed' }],
    },
  ]
}

function lineOf(container, linkId) {
  return container.querySelector(`[data-link-line="${linkId}"]`)
}

// jsdom has no layout, so the test says how far down the board each dot is,
// and how far the board has been scrolled up past the top of the window.
function layOut(board) {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function place() {
    const onBoard = this.closest?.('.link-board') != null
    const top = (board.dots[this.dataset?.linkDot] ?? 0) - (onBoard ? board.scrolled : 0)
    return { x: 0, y: top, left: 0, right: 0, top, bottom: top, width: 0, height: 0 }
  })
}

describe('LinkBoard preview (F2)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    delete document.elementFromPoint
  })

  it('brings out the links of the card under the pointer and fades the rest', async () => {
    const user = userEvent.setup()
    const { container } = renderBoard({ events: buildLinkedEvents() })

    await user.hover(screen.getByRole('button', { name: /add versioned sqlite migrations/i }))

    expect(nodeFor('Add versioned SQLite migrations')).toHaveAttribute('data-spot', 'self')
    expect(nodeFor('Database uses SQLite')).toHaveAttribute('data-spot', 'linked')
    expect(within(nodeFor('Database uses SQLite')).getByText('待確認')).toBeInTheDocument()
    expect(nodeFor('Add the link store')).toHaveAttribute('data-spot', 'dim')
    expect(nodeFor('CI must pass')).toHaveAttribute('data-spot', 'dim')
    expect(lineOf(container, '3')).toHaveClass('link-line--hot')
    expect(lineOf(container, '4')).toHaveClass('link-line--dim')

    await user.unhover(screen.getByRole('button', { name: /add versioned sqlite migrations/i }))

    expect(container.querySelector('[data-spot]')).toBeNull()
    expect(lineOf(container, '3')).not.toHaveClass('link-line--hot')
    expect(lineOf(container, '4')).not.toHaveClass('link-line--dim')
    expect(within(nodeFor('Database uses SQLite')).queryByText('待確認')).not.toBeInTheDocument()
  })

  it('keeps the preview while the pointer crosses from one card to the next', () => {
    const { container } = renderBoard({ events: buildLinkedEvents() })

    const list = screen.getByRole('list', { name: 'Pull requests' })
    fireEvent.pointerEnter(nodeFor('Add versioned SQLite migrations'))
    // Off the card and onto the gap below it, which belongs to the list.
    fireEvent.pointerLeave(nodeFor('Add versioned SQLite migrations'), { relatedTarget: list })
    expect(nodeFor('Add versioned SQLite migrations')).toHaveAttribute('data-spot', 'self')

    fireEvent.pointerEnter(nodeFor('Add the link store'))
    expect(nodeFor('Add the link store')).toHaveAttribute('data-spot', 'self')
    expect(lineOf(container, '4')).toHaveClass('link-line--hot')

    fireEvent.pointerLeave(list)
    expect(container.querySelector('[data-spot]')).toBeNull()
  })

  it('previews over the selected card and gives the selection back afterwards', async () => {
    const user = userEvent.setup()
    const { container } = renderBoard({ events: buildLinkedEvents(), selectedId: 'pr:22' })
    expect(lineOf(container, '4')).toHaveClass('link-line--hot')
    expect(container.querySelector('[data-spot]')).toBeNull()

    await user.hover(screen.getByRole('button', { name: /database uses sqlite/i }))
    expect(lineOf(container, '3')).toHaveClass('link-line--hot')
    expect(lineOf(container, '4')).toHaveClass('link-line--dim')
    expect(nodeFor('Add the link store')).toHaveAttribute('data-spot', 'dim')

    await user.unhover(screen.getByRole('button', { name: /database uses sqlite/i }))
    expect(lineOf(container, '4')).toHaveClass('link-line--hot')
    expect(lineOf(container, '3')).not.toHaveClass('link-line--hot')
    expect(within(nodeFor('CI must pass')).getByText('已確認')).toBeInTheDocument()
  })

  it('changes nothing for a card that has no link', async () => {
    const user = userEvent.setup()
    const events = buildEvents([{ id: '3', prNumber: 15, status: 'pending' }])
    const { container } = renderBoard({ events, selectedId: 'pr:15' })

    await user.hover(screen.getByRole('button', { name: /add the link store/i }))

    expect(container.querySelector('[data-spot]')).toBeNull()
    expect(lineOf(container, '3')).toHaveClass('link-line--hot')
  })

  it('does not preview under a finger, or while a line is being pulled', () => {
    const { container } = renderBoard({ events: buildLinkedEvents() })

    fireEvent.pointerEnter(nodeFor('Add versioned SQLite migrations'), { pointerType: 'touch' })
    expect(container.querySelector('[data-spot]')).toBeNull()

    pullLine('CI must pass', 'Add versioned SQLite migrations')
    fireEvent.pointerEnter(nodeFor('Add versioned SQLite migrations'), { pointerType: 'mouse' })
    expect(container.querySelector('[data-spot]')).toBeNull()
    expect(nodeFor('Add versioned SQLite migrations')).toHaveAttribute('data-drop', 'hover')

    // Dropped away from any card: the line is gone and the pointer is still on the card.
    document.elementFromPoint = () => null
    fireEvent.pointerUp(window)
    expect(nodeFor('Add versioned SQLite migrations')).toHaveAttribute('data-spot', 'self')
  })

  it('previews the card reached with Tab, but not a card focused by a script', async () => {
    const user = userEvent.setup()
    const { container } = renderBoard({ events: buildLinkedEvents() })

    act(() => screen.getByRole('button', { name: /database uses sqlite/i }).focus())
    expect(container.querySelector('[data-spot]')).toBeNull()
    act(() => document.activeElement.blur())

    // Only the first Tab is checked: jsdom reports :focus-visible for the first
    // Tab of a document and not for the ones after it, unlike a browser.
    await user.tab()
    expect(screen.getByRole('button', { name: /add the link store/i })).toHaveFocus()
    expect(nodeFor('Add the link store')).toHaveAttribute('data-spot', 'self')
    expect(nodeFor('CI must pass')).toHaveAttribute('data-spot', 'linked')
    expect(nodeFor('Add versioned SQLite migrations')).toHaveAttribute('data-spot', 'dim')

    act(() => document.activeElement.blur())
    expect(container.querySelector('[data-spot]')).toBeNull()
  })

  it('names the linked cards that are scrolled out of sight, at the edge they are past', async () => {
    const user = userEvent.setup()
    const board = {
      scrolled: 0,
      dots: { 'pr:22': 100, 'pr:15': window.innerHeight + 200, [DECISION_ID]: 120, 'ci-must-pass': 300 },
    }
    layOut(board)
    const { container } = renderBoard({ events: buildLinkedEvents() })

    await user.hover(screen.getByRole('button', { name: /database uses sqlite/i }))

    const below = container.querySelector('.link-edge[data-edge="below"]')
    expect(below).toHaveTextContent('↓ 下方還有 1 個')
    expect(below).toHaveTextContent('#15')
    expect(below).toHaveTextContent('待確認')
    // In the column the hidden card is in, on the far side from the pointer.
    expect(within(below.closest('.link-column')).getByRole('list', { name: 'Pull requests' })).toBeInTheDocument()
    expect(container.querySelector('.link-edge[data-edge="above"]')).toBeNull()

    // The board is scrolled until that card has gone past the top of the window.
    board.scrolled = window.innerHeight + 300
    fireEvent.scroll(window)
    await waitFor(() =>
      expect(container.querySelector('.link-edge[data-edge="above"]')).toHaveTextContent('↑ 上方還有 1 個'),
    )
    expect(container.querySelector('.link-edge[data-edge="below"]')).toBeNull()

    // And back to where the card is on screen: nothing to point out.
    board.scrolled = 400
    fireEvent.scroll(window)
    await waitFor(() => expect(container.querySelector('.link-edge')).toBeNull())
  })

  it('names a hidden decision by its title when a pull request is previewed', async () => {
    const user = userEvent.setup()
    layOut({ scrolled: 500, dots: { 'pr:15': 700, [DECISION_ID]: 200 } })
    const { container } = renderBoard({ events: buildLinkedEvents() })

    await user.hover(screen.getByRole('button', { name: /add versioned sqlite migrations/i }))

    const above = container.querySelector('.link-edge[data-edge="above"]')
    expect(above).toHaveTextContent('Database uses SQLite')
    expect(within(above.closest('.link-column')).getByRole('list', { name: '決策' })).toBeInTheDocument()

    await user.unhover(screen.getByRole('button', { name: /add versioned sqlite migrations/i }))
    expect(container.querySelector('.link-edge')).toBeNull()
  })
})
