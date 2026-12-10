import { act, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Countdown } from './Countdown'

const tick = (ms = 1000) => act(() => vi.advanceTimersByTime(ms))

describe('Countdown', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  it('counts 3, 2, 1 and completes once', () => {
    const onComplete = vi.fn()
    render(
      <StrictMode>
        <Countdown onComplete={onComplete} />
      </StrictMode>,
    )

    for (const value of ['3', '2', '1']) {
      expect(screen.getByRole('timer')).toHaveTextContent(value)
      expect(onComplete).not.toHaveBeenCalled()
      tick()
    }
    tick(5000)

    expect(onComplete).toHaveBeenCalledOnce()
  })

  it('keeps its pace when the parent re-renders with a new callback', () => {
    const first = vi.fn()
    const second = vi.fn()
    const { rerender } = render(<Countdown from={2} onComplete={first} />)

    tick(600)
    rerender(<Countdown from={2} onComplete={second} />)
    tick(400)
    expect(screen.getByRole('timer')).toHaveTextContent('1')
    tick()

    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledOnce()
  })

  it('does not fire after unmounting', () => {
    const onComplete = vi.fn()
    const { unmount } = render(<Countdown from={1} onComplete={onComplete} />)

    unmount()
    tick(5000)

    expect(onComplete).not.toHaveBeenCalled()
  })
})
