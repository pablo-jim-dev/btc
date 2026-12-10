import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { prefersReducedMotion, usePrefersReducedMotion } from './usePrefersReducedMotion'

const stubMatchMedia = (matches: boolean) => {
  const listeners = new Set<() => void>()
  const query = {
    matches,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }
  vi.stubGlobal('matchMedia', () => query)
  return {
    change: (next: boolean) => {
      query.matches = next
      listeners.forEach((listener) => listener())
    },
  }
}

afterEach(() => {
  Reflect.deleteProperty(window, 'matchMedia')
})

describe('usePrefersReducedMotion', () => {
  it('is false where matchMedia does not exist', () => {
    expect(prefersReducedMotion()).toBe(false)
    expect(renderHook(() => usePrefersReducedMotion()).result.current).toBe(false)
  })

  it('follows the system setting live', () => {
    const media = stubMatchMedia(false)
    const { result } = renderHook(() => usePrefersReducedMotion())
    expect(result.current).toBe(false)

    act(() => media.change(true))

    expect(result.current).toBe(true)
  })
})
