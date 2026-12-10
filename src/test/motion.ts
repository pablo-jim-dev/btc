/** Utilidades para simular el acelerómetro (jsdom implementa `DeviceMotionEvent`). */
import { vi } from 'vitest'

interface Axes {
  x: number | null
  y: number | null
  z: number | null
}

export const motionEvent = (init: DeviceMotionEventInit = {}): DeviceMotionEvent =>
  new DeviceMotionEvent('devicemotion', init)

export const emitMotion = (acceleration: Axes): void => {
  window.dispatchEvent(motionEvent({ acceleration }))
}

/** Más que `MIN_HIT_INTERVAL_MS`: cada llamada es un golpe distinto. */
const SHAKE_GAP_MS = 200

/** Un pico y su vuelta al reposo. Requiere timers falsos. */
export const emitHit = (): void => {
  vi.advanceTimersByTime(SHAKE_GAP_MS)
  emitMotion({ x: 20, y: 0, z: 0 })
  emitMotion({ x: 0, y: 0, z: 0 })
}

/** Simula el `requestPermission` de iOS 13+ (se deshace con `vi.unstubAllGlobals`). */
export const stubMotionPermission = (answer: PermissionState | Error) => {
  const requestPermission = vi.fn(() =>
    answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer),
  )
  vi.stubGlobal(
    'DeviceMotionEvent',
    Object.assign(class extends window.DeviceMotionEvent {}, { requestPermission }),
  )
  return requestPermission
}
