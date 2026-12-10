import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { emitHit, emitMotion } from '@/test/motion'
import { PUBLISH_INTERVAL_MS, useShakeDetector } from './useShakeDetector'

const setup = (isActive = true, maxHits = 1000) =>
  renderHook((props) => useShakeDetector(props), { initialProps: { isActive, maxHits } })

const shake = (times: number) =>
  act(() => {
    for (let i = 0; i < times; i += 1) emitHit()
  })

const nextFrame = () => act(() => void vi.advanceTimersByTime(PUBLISH_INTERVAL_MS * 2))

beforeEach(() => {
  vi.useFakeTimers()
})

describe('useShakeDetector', () => {
  it('counts the hits while active', () => {
    const { result } = setup()

    shake(3)
    nextFrame()

    expect(result.current.hits).toBe(3)
    expect(result.current.readHits()).toBe(3)
  })

  it('does not listen while inactive', () => {
    const { result } = setup(false)

    shake(3)
    nextFrame()

    expect(result.current.readHits()).toBe(0)
  })

  it('does not re-render on every sensor reading', () => {
    let renders = 0
    renderHook(() => {
      renders += 1
      return useShakeDetector({ isActive: true, maxHits: 1000 })
    })
    nextFrame()
    const before = renders

    act(() => {
      for (let i = 0; i < 60; i += 1) emitMotion({ x: 1, y: 1, z: 1 })
    })
    nextFrame()

    expect(renders).toBe(before)
  })

  it('keeps the final count and stops listening when the round ends', () => {
    const { result, rerender } = setup()
    shake(2)

    rerender({ isActive: false, maxHits: 1000 })
    shake(5)

    expect(result.current.readHits()).toBe(2)
  })

  it('starts from zero on the next round', () => {
    const { result, rerender } = setup()
    shake(2)
    rerender({ isActive: false, maxHits: 1000 })

    rerender({ isActive: true, maxHits: 1000 })
    nextFrame()

    expect(result.current.hits).toBe(0)
  })

  it('never reports more than the server accepts', () => {
    const { result } = setup(true, 2)

    shake(5)
    nextFrame()

    expect(result.current.hits).toBe(2)
    expect(result.current.readHits()).toBe(2)
  })

  it('removes the listener and the animation frame on unmount', () => {
    const remove = vi.spyOn(window, 'removeEventListener')
    const { unmount } = setup()

    unmount()

    expect(remove).toHaveBeenCalledWith('devicemotion', expect.any(Function))
    expect(vi.getTimerCount()).toBe(0)
    remove.mockRestore()
  })
})
