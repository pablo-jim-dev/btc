import type { Page } from '@playwright/test'

/** Un pico (20 m/s²) cada 200 ms: ~5 golpes/s, por encima de HIT_THRESHOLD (12). */
const SHAKE_STEP_MS = 100
const PEAK = 20

/**
 * Simula a alguien agitando el móvil: emite `devicemotion` desde que carga la página y
 * responde "granted" al permiso (como iOS 13+ tras tocar «Permitir»).
 */
export const simulateShaking = async (page: Page): Promise<void> => {
  await page.addInitScript(
    ({ stepMs, peak }) => {
      Object.defineProperty(window.DeviceMotionEvent, 'requestPermission', {
        configurable: true,
        value: () => Promise.resolve('granted'),
      })
      let isPeak = false
      window.setInterval(() => {
        isPeak = !isPeak
        const x = isPeak ? peak : 0
        window.dispatchEvent(
          new DeviceMotionEvent('devicemotion', {
            acceleration: { x, y: 0, z: 0 },
            accelerationIncludingGravity: { x, y: 0, z: 9.81 },
            interval: stepMs,
          }),
        )
      }, stepMs)
    },
    { stepMs: SHAKE_STEP_MS, peak: PEAK },
  )
}
