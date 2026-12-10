import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { adminSession } from './adminSession'

describe('adminSession', () => {
  it('stores the token in sessionStorage', () => {
    expect(adminSession.getToken()).toBeNull()

    adminSession.setToken('jwt-1')

    expect(adminSession.getToken()).toBe('jwt-1')
    expect(Object.values(sessionStorage)).toContain('jwt-1')
    expect(localStorage.length).toBe(0)
  })

  it('clears only the token that failed, never a newer one', () => {
    adminSession.setToken('new')

    adminSession.clearIfCurrent('old')
    expect(adminSession.getToken()).toBe('new')

    adminSession.clearIfCurrent('new')
    expect(adminSession.getToken()).toBeNull()
  })

  it('notifies subscribers until they unsubscribe', () => {
    const listener = vi.fn()
    const unsubscribe = adminSession.subscribe(listener)

    adminSession.setToken('a')
    adminSession.clear()
    unsubscribe()
    adminSession.setToken('b')

    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('keeps the session in memory when the browser blocks storage', () => {
    onTestFinished(() => {
      vi.restoreAllMocks()
    })
    const blocked = () => {
      throw new DOMException('Blocked', 'SecurityError')
    }
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked)
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(blocked)

    expect(adminSession.getToken()).toBeNull()
    adminSession.setToken('jwt-memory')
    expect(adminSession.getToken()).toBe('jwt-memory')
    adminSession.clear()
    expect(adminSession.getToken()).toBeNull()
  })
})
