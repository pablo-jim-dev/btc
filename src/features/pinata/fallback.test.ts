import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { pinataFallback, usePinataFallback } from './fallback'

describe('pinataFallback', () => {
  it('starts without a fallback', () => {
    expect(pinataFallback.get()).toBeNull()
  })

  it('remembers the reason for the rest of the session', () => {
    pinataFallback.report('context-lost')

    expect(pinataFallback.get()).toBe('context-lost')
    expect(sessionStorage.getItem('btc.pinata.fallback')).toBe('context-lost')
  })

  it('keeps the first reason', () => {
    pinataFallback.report('low-performance')
    pinataFallback.report('render-error')

    expect(pinataFallback.get()).toBe('low-performance')
  })

  it('ignores values it does not know', () => {
    sessionStorage.setItem('btc.pinata.fallback', 'whatever')

    expect(pinataFallback.get()).toBeNull()
  })

  it('notifies subscribers and can be cleared (dev lab)', () => {
    const listener = vi.fn()
    const unsubscribe = pinataFallback.subscribe(listener)

    pinataFallback.report('chunk-error')
    pinataFallback.clear()
    unsubscribe()
    pinataFallback.report('chunk-error')

    expect(listener).toHaveBeenCalledTimes(2)
    expect(pinataFallback.get()).toBe('chunk-error')
  })

  it('re-renders the components that read it', () => {
    const { result } = renderHook(() => usePinataFallback())
    expect(result.current).toBeNull()

    act(() => pinataFallback.report('render-error'))

    expect(result.current).toBe('render-error')
  })
})
