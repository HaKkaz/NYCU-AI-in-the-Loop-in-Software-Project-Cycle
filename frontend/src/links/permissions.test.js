import { describe, expect, it } from 'vitest'
import { availableActions, requiresComment } from './permissions.js'

const link = (status) => ({ id: '1', status, createdBy: 'Alex' })

// One case per row of the spec §7 table, from both the creator's and another
// member's point of view.
describe('availableActions (spec §7)', () => {
  it.each([
    ['pending', 'Sam', ['confirm', 'dispute']],
    ['pending', 'Alex', ['withdraw']],
    ['disputed', 'Alex', ['respond', 'withdraw']],
    ['disputed', 'Sam', []],
    ['confirmed', 'Sam', ['dispute']],
    ['confirmed', 'Alex', ['dispute']],
    ['withdrawn', 'Alex', []],
  ])('%s link, actor %s → %j', (status, actor, expected) => {
    expect(availableActions(link(status), actor)).toEqual(expected)
  })

  it('offers nothing before the user has entered a name', () => {
    expect(availableActions(link('pending'), '')).toEqual([])
  })

  it('never lets the creator confirm their own link', () => {
    expect(availableActions(link('pending'), 'Alex')).not.toContain('confirm')
  })
})

describe('requiresComment', () => {
  it('requires a comment only for dispute and respond', () => {
    expect(requiresComment('dispute')).toBe(true)
    expect(requiresComment('respond')).toBe(true)
    expect(requiresComment('confirm')).toBe(false)
    expect(requiresComment('withdraw')).toBe(false)
  })
})
