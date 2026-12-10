import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useGameTimer } from './useGameTimer'

const setup = (isRunning = true) => {
  const onExpire = vi.fn()
  const hook = renderHook((props) => useGameTimer({ durationSec: 40, onExpire, ...props }), {
    initialProps: { isRunning },
  })
  return { ...hook, onExpire }
}

const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms))

beforeEach(() => {
  vi.useFakeTimers()
})

describe('useGameTimer', () => {
  it('counts the seconds left', () => {
    const { result } = setup()
    expect(result.current).toBe(40)

    pass(1_000)

    expect(result.current).toBe(39)
  })

  it('expires once, exactly when the time is over', () => {
    const { result, onExpire } = setup()

    pass(39_800)
    expect(onExpire).not.toHaveBeenCalled()
    pass(200)
    pass(5_000)

    expect(onExpire).toHaveBeenCalledOnce()
    expect(result.current).toBe(0)
  })

  it('uses the wall clock, so a frozen tab does not stretch the round', () => {
    const { onExpire } = setup()

    vi.setSystemTime(Date.now() + 60_000)
    pass(200)

    expect(onExpire).toHaveBeenCalledOnce()
  })

  it('waits until it is running', () => {
    const { result, onExpire } = setup(false)

    pass(60_000)

    expect(result.current).toBe(40)
    expect(onExpire).not.toHaveBeenCalled()
  })

  it('starts over on a new round', () => {
    const { result, rerender } = setup()
    pass(40_000)
    rerender({ isRunning: false })

    rerender({ isRunning: true })

    expect(result.current).toBe(40)
  })

  it('clears its timer on unmount', () => {
    const { unmount } = setup()

    unmount()

    expect(vi.getTimerCount()).toBe(0)
  })
})
