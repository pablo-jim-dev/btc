import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useWakeLock } from './useWakeLock'

const release = vi.fn(() => Promise.resolve())

const stubWakeLock = (request = vi.fn(() => Promise.resolve({ release }))) => {
  Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } })
  return request
}

const flush = () => act(() => Promise.resolve())

afterEach(() => {
  Reflect.deleteProperty(navigator, 'wakeLock')
  release.mockClear()
})

describe('useWakeLock', () => {
  it('keeps the screen on while active and releases it after', async () => {
    const request = stubWakeLock()
    const { rerender } = renderHook(useWakeLock, { initialProps: true })
    await flush()
    expect(request).toHaveBeenCalledWith('screen')

    rerender(false)

    expect(release).toHaveBeenCalledOnce()
  })

  it('releases a lock that arrives after it is no longer wanted', async () => {
    stubWakeLock()
    const { unmount } = renderHook(useWakeLock, { initialProps: true })

    unmount()
    await flush()

    expect(release).toHaveBeenCalledOnce()
  })

  it('does nothing where the API is missing or refuses', async () => {
    expect(() => renderHook(useWakeLock, { initialProps: true })).not.toThrow()
    stubWakeLock(vi.fn(() => Promise.reject(new DOMException('low battery', 'NotAllowedError'))))

    const { unmount } = renderHook(useWakeLock, { initialProps: true })
    await flush()
    unmount()

    expect(release).not.toHaveBeenCalled()
  })
})
