import { describe, expect, it, vi } from 'vitest'
import { startResponse } from '@/test/fixtures'
import { attemptStore, hasTimeToPlay, type StoredAttempt } from './attemptStore'

const attempt: StoredAttempt = {
  attemptToken: startResponse.attemptToken,
  rules: startResponse.rules,
  score: null,
  startedAt: 1_000_000,
}
const registrant = { name: 'Ana', lastname: 'Ruiz', email: 'ana@example.com' }

describe('attemptStore', () => {
  it('keeps the attempt and the registrant in the tab', () => {
    attemptStore.saveAttempt(attempt)
    attemptStore.saveRegistrant(registrant)

    expect(attemptStore.loadAttempt()).toEqual(attempt)
    expect(attemptStore.loadRegistrant()).toEqual(registrant)
    expect(sessionStorage.length).toBe(2)
  })

  it('forgets only the attempt', () => {
    attemptStore.saveAttempt(attempt)
    attemptStore.saveRegistrant(registrant)

    attemptStore.clearAttempt()

    expect(attemptStore.loadAttempt()).toBeNull()
    expect(attemptStore.loadRegistrant()).toEqual(registrant)
  })

  it('forgets everything once the participation is sent', () => {
    attemptStore.saveAttempt(attempt)
    attemptStore.saveRegistrant(registrant)

    attemptStore.clearAll()

    expect(sessionStorage.length).toBe(0)
  })

  it.each(['no es json', '{"attemptToken":1}', 'null'])('discards a stored %s', (raw) => {
    attemptStore.saveAttempt(attempt)
    const key = sessionStorage.key(0) ?? ''
    sessionStorage.setItem(key, raw)

    expect(attemptStore.loadAttempt()).toBeNull()
  })

  it('keeps working in memory when the browser blocks storage', () => {
    const blocked = () => {
      throw new DOMException('blocked', 'SecurityError')
    }
    const spies = (['getItem', 'setItem', 'removeItem'] as const).map((method) =>
      vi.spyOn(Storage.prototype, method).mockImplementation(blocked),
    )

    attemptStore.saveAttempt(attempt)
    expect(attemptStore.loadAttempt()).toEqual(attempt)
    attemptStore.clearAll()
    expect(attemptStore.loadAttempt()).toBeNull()

    spies.forEach((spy) => spy.mockRestore())
  })
})

describe('hasTimeToPlay', () => {
  const minutesLater = (minutes: number) => attempt.startedAt + minutes * 60_000

  it('allows a round that can still be sent within the server window', () => {
    expect(hasTimeToPlay(attempt, minutesLater(13))).toBe(true)
  })

  it('refuses a round that would end after the window', () => {
    expect(hasTimeToPlay(attempt, minutesLater(14))).toBe(false)
  })
})
