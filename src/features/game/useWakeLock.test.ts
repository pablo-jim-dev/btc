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

  it('asks again when the player comes back to the page', async () => {
    const request = stubWakeLock()
    const { rerender } = renderHook(useWakeLock, { initialProps: true })
    await flush()

    document.dispatchEvent(new Event('visibilitychange')) // jsdom: siempre "visible"
    await flush()
    expect(request).toHaveBeenCalledTimes(2)

    rerender(false)
    document.dispatchEvent(new Event('visibilitychange'))
    expect(request).toHaveBeenCalledTimes(2)
  })

  it('waits until the page is visible', async () => {
    const request = stubWakeLock()
    renderHook(useWakeLock, { initialProps: true })
    const hidden = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')

    document.dispatchEvent(new Event('visibilitychange'))
    await flush()

    expect(request).toHaveBeenCalledOnce()
    hidden.mockRestore()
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
