/**
 * Efectos de la rotura en función del tiempo desde el golpe final (segundos) y de cada golpe en
 * función del destello del péndulo (1 al golpear → 0).
 */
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

/** Tirón máximo de cámara (unidades) en un golpe: corto y seco. */
export const HIT_KICK = 0.035
/** Fracción del destello de la rotura que se ve en cada golpe. */
export const HIT_LIGHT_SHARE = 0.3

/** Tirón de cámara del golpe: senos rápidos con la envolvente del destello. */
export const hitKick = (flash: number, time: number): Vec3 => {
  if (flash <= 0) return [0, 0, 0]
  const amplitude = HIT_KICK * Math.min(1, flash) ** 2
  return [amplitude * 0.8 * Math.sin(time * 61), amplitude * 0.6 * Math.sin(time * 47 + 1.1), 0]
}

export const hitLight = (flash: number): number => HIT_LIGHT_SHARE * Math.min(1, Math.max(0, flash))
