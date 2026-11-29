import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import Timeline from '../timeline/Timeline.jsx'
import { DECISION_DRAG_TYPE, useLinkDrag } from './useLinkDrag.js'

const events = [
  {
    id: '2026-11-29-database-uses-sqlite',
    type: 'decision',
    title: 'Database uses SQLite',
    summary: '',
    occurredAt: '2026-11-29T00:00:00Z',
    author: 'HaKkaz',
    linkedPullRequests: [],
  },
  {
    id: 'pr:15',
    number: 15,
    type: 'pull_request',
    title: 'Add versioned SQLite migrations',
    summary: '',
    occurredAt: '2026-11-29T05:40:00Z',
    author: 'iris2617',
    linkedPullRequests: [],
  },
]

function createDataTransfer() {
  const data = {}
  return {
    types: [],
    effectAllowed: 'all',
    dropEffect: 'none',
    setData(type, value) {
      data[type] = value
      if (!this.types.includes(type)) this.types.push(type)
    },
    getData: (type) => data[type] ?? '',
  }
}

function Harness({ enabled = true, onLinkRequest }) {
  const { getItemProps } = useLinkDrag({ enabled, onLinkRequest })
  return (
    <Timeline events={events} selectedId={null} onSelect={() => {}} getItemProps={getItemProps} />
  )
}

function itemFor(title) {
  return screen.getByRole('button', { name: new RegExp(title, 'i') }).closest('li')
}

describe('useLinkDrag (F4)', () => {
  it('requests a link when a decision is dropped on a PR', () => {
    const onLinkRequest = vi.fn()
    render(<Harness onLinkRequest={onLinkRequest} />)
    const dataTransfer = createDataTransfer()

    const decision = itemFor('Database uses SQLite')
    const pullRequest = itemFor('Add versioned SQLite migrations')
    expect(decision).toHaveAttribute('draggable', 'true')

    fireEvent.dragStart(decision, { dataTransfer })
    expect(dataTransfer.getData(DECISION_DRAG_TYPE)).toBe('2026-11-29-database-uses-sqlite')

    fireEvent.dragOver(pullRequest, { dataTransfer })
    expect(pullRequest).toHaveAttribute('data-drag-state', 'target')

    fireEvent.drop(pullRequest, { dataTransfer })
    expect(onLinkRequest).toHaveBeenCalledWith({
      decisionId: '2026-11-29-database-uses-sqlite',
      pullRequestId: 'pr:15',
    })
    expect(pullRequest).not.toHaveAttribute('data-drag-state')
  })

  it('ignores drops that do not carry a decision', () => {
    const onLinkRequest = vi.fn()
    render(<Harness onLinkRequest={onLinkRequest} />)
    const dataTransfer = createDataTransfer()
    dataTransfer.setData('text/plain', 'some selected text')

    fireEvent.drop(itemFor('Add versioned SQLite migrations'), { dataTransfer })
    expect(onLinkRequest).not.toHaveBeenCalled()
  })

  it('does not make nodes draggable before the user enters a name', () => {
    render(<Harness enabled={false} onLinkRequest={vi.fn()} />)
    expect(itemFor('Database uses SQLite')).not.toHaveAttribute('draggable')
  })
})
