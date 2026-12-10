/** Efectos de la rotura en función del tiempo desde el golpe final (segundos). */
import type { Vec3 } from './vec'

export const FLASH_SECONDS = 0.35
const SHAKE_AMPLITUDE = 0.09
const SHAKE_DECAY = 5
const FRAMING_START = 0.25
const FRAMING_END = 1.6

/** Destello: 1 al romper → 0 en `FLASH_SECONDS`. */
export const flashAt = (time: number): number => {
  if (time < 0 || time >= FLASH_SECONDS) return 0
  return (1 - time / FLASH_SECONDS) ** 2
}

/** Temblor de cámara: senos desfasados (determinista) que se apagan rápido. */
export const shakeAt = (time: number): Vec3 => {
  if (time < 0 || !Number.isFinite(time)) return [0, 0, 0]
  const amplitude = SHAKE_AMPLITUDE * Math.exp(-SHAKE_DECAY * time)
  return [
    amplitude * Math.sin(time * 71),
    amplitude * Math.sin(time * 53 + 1.3),
    amplitude * 0.5 * Math.sin(time * 37 + 2.1),
  ]
}

const smoothstep = (from: number, to: number, value: number): number => {
  const x = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return x * x * (3 - 2 * x)
}

/** 0 = encuadre de la piñata colgada, 1 = encuadre del suelo con los restos. */
export const framingAt = (time: number): number => smoothstep(FRAMING_START, FRAMING_END, time)
