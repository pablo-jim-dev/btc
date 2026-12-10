import { afterEach, describe, expect, it, vi } from 'vitest'
import { attemptStore } from '@/features/game/attemptStore'
import { startResponse } from '@/test/fixtures'
import { stubMotionPermission } from '@/test/motion'
import { enterGame } from './enterGame'

const attempt = {
  attemptToken: startResponse.attemptToken,
  rules: startResponse.rules,
  score: null,
  startedAt: Date.now(),
}

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15'
const IPAD_AS_MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15'
const ANDROID = 'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 Chrome/158.0'

const setup = (userAgent: string, touchPoints = 5) => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent)
  Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value: touchPoints })
  const navigate = vi.fn()
  const replace = vi.fn()
  vi.stubGlobal('location', { ...window.location, replace })
  return { navigate, replace }
}

afterEach(() => {
  vi.restoreAllMocks()
  Reflect.deleteProperty(navigator, 'maxTouchPoints')
  attemptStore.clearAll()
})

describe('enterGame', () => {
  it.each([
    ['an iPhone', IPHONE, 5],
    ['an iPad that calls itself a Mac', IPAD_AS_MAC, 5],
  ])('loads a fresh page on %s so shaking does not offer to undo', (_label, agent, touches) => {
    const { navigate, replace } = setup(agent, touches)
    attemptStore.saveAttempt(attempt)

    enterGame(navigate)

    // Se carga `/` (existe en cualquier hosting) y el registro reanuda en `/play`.
    expect(replace).toHaveBeenCalledWith('/')
    expect(navigate).not.toHaveBeenCalled()
  })

  it.each([
    ['Android, even though Chrome also asks for motion permission', ANDROID, 5],
    ['a Mac without a touch screen', IPAD_AS_MAC, 0],
  ])('navigates inside the app on %s', (_label, agent, touches) => {
    const { navigate, replace } = setup(agent, touches)
    stubMotionPermission('granted')
    attemptStore.saveAttempt(attempt)

    enterGame(navigate)

    expect(navigate).toHaveBeenCalledWith('/play')
    expect(replace).not.toHaveBeenCalled()
  })

  it('does not reload when the attempt would be lost', () => {
    const { navigate, replace } = setup(IPHONE)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    attemptStore.saveAttempt(attempt)

    enterGame(navigate)

    expect(replace).not.toHaveBeenCalled()
    expect(navigate).toHaveBeenCalledWith('/play')
  })
})
