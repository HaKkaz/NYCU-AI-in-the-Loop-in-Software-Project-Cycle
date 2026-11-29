import { act, render, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import IdentityInput from './IdentityInput.jsx'
import { ACTOR_STORAGE_KEY, useActor } from './identity.js'

afterEach(() => window.localStorage.clear())

describe('IdentityInput (F11)', () => {
  it('cannot be submitted with a blank name', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<IdentityInput actor="" onChange={onChange} />)

    const submit = screen.getByRole('button', { name: '開始' })
    expect(submit).toBeDisabled()
    await user.type(screen.getByLabelText('你的名字'), '   ')
    expect(submit).toBeDisabled()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('reports the trimmed name', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<IdentityInput actor="" onChange={onChange} />)

    await user.type(screen.getByLabelText('你的名字'), '  u7chi  ')
    await user.click(screen.getByRole('button', { name: '開始' }))

    expect(onChange).toHaveBeenCalledWith('u7chi')
  })

  it('shows the current name and lets the user change it', async () => {
    const user = userEvent.setup()
    render(<IdentityInput actor="milktea7654" onChange={() => {}} />)

    expect(screen.getByText('milktea7654')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '更換' }))
    expect(screen.getByLabelText('你的名字')).toHaveValue('milktea7654')
  })
})

describe('useActor', () => {
  it('keeps the name in localStorage across reloads', () => {
    const first = renderHook(() => useActor())
    act(() => first.result.current[1]('  Sam '))
    expect(first.result.current[0]).toBe('Sam')
    expect(window.localStorage.getItem(ACTOR_STORAGE_KEY)).toBe('Sam')

    const second = renderHook(() => useActor())
    expect(second.result.current[0]).toBe('Sam')
  })
})
