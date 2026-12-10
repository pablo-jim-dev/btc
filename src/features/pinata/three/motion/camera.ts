/** Encuadres de la cámara: la piñata colgada y, tras la rotura, el suelo con los restos. */
import { add, type Vec3 } from './vec'

export interface CameraPose {
  readonly position: Vec3
  readonly target: Vec3
}

/**
 * El canvas es más grande que la caja de la piñata (y transparente, sin eventos): así el vaivén y
 * la explosión no se cortan en el borde de la caja, y en reposo la estrella la llena como la 2D.
 */
export const CANVAS_OVERSCAN = 1.3

export const CAMERA = {
  fov: 30,
  near: 0.1,
  far: 30,
  hanging: { position: [0, 0.1, 5.5], target: [0, -0.02, 0] },
  floor: { position: [0, 0.9, 5.1], target: [0, -0.85, 0] },
} as const satisfies { hanging: CameraPose; floor: CameraPose } & Record<string, unknown>

/** Semilado de la caja (cuadrada) de la piñata en el plano de la estrella, con la cámara colgada. */
export const BOX_HALF_SIZE =
  (CAMERA.hanging.position[2] * Math.tan((CAMERA.fov * Math.PI) / 360)) / CANVAS_OVERSCAN

const mix = (from: Vec3, to: Vec3, amount: number): Vec3 => [
  from[0] + (to[0] - from[0]) * amount,
  from[1] + (to[1] - from[1]) * amount,
  from[2] + (to[2] - from[2]) * amount,
]

/** `framing` 0 → colgada, 1 → suelo; el temblor mueve cámara y objetivo a la vez. */
export const cameraPose = (framing: number, shake: Vec3): CameraPose => {
  if (framing === 0 && shake.every((value) => value === 0)) return CAMERA.hanging
  if (framing === 1 && shake.every((value) => value === 0)) return CAMERA.floor
  return {
    position: add(mix(CAMERA.hanging.position, CAMERA.floor.position, framing), shake),
    target: add(mix(CAMERA.hanging.target, CAMERA.floor.target, framing), shake),
  }
}
