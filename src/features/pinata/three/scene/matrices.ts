/**
 * Frontera con three: convierte las poses puras (tuplas) en matrices. Es el único sitio que
 * escribe en objetos de three, siempre en el `target` que se le pasa y con temporales
 * reutilizados (nada de basura por frame).
 */
import { Matrix4, Quaternion, Vector3 } from 'three'
import type { FringeStrip } from '../model/fringeLayout'
import type { Body } from '../motion/physics'
import { PIVOT, type PieceOffset } from '../motion/rig'
import type { Quat, Vec3 } from '../motion/vec'

const MAX_SQUASH = 0.3

export interface Scratch {
  readonly matrix: Matrix4
  readonly quaternion: Quaternion
  readonly position: Vector3
  readonly scale: Vector3
  readonly axes: readonly [Vector3, Vector3, Vector3]
}

export const createScratch = (): Scratch => ({
  matrix: new Matrix4(),
  quaternion: new Quaternion(),
  position: new Vector3(),
  scale: new Vector3(),
  axes: [new Vector3(), new Vector3(), new Vector3()],
})

const setQuaternion = (target: Quaternion, q: Quat) => target.set(q[0], q[1], q[2], q[3])

/** Gancho → giro del péndulo → sacudida y squash (sobre el centro de la estrella). */
export const writeRigMatrix = (
  target: Matrix4,
  rotation: Quat,
  squash: number,
  scratch: Scratch,
  roll = 0,
) => {
  const amount = Math.max(-MAX_SQUASH, Math.min(MAX_SQUASH, squash))
  const [x, y, z] = PIVOT
  target.makeTranslation(x, y, z)
  target.multiply(
    scratch.matrix.makeRotationFromQuaternion(setQuaternion(scratch.quaternion, rotation)),
  )
  target.multiply(scratch.matrix.makeTranslation(-x, -y, -z))
  if (roll !== 0) target.multiply(scratch.matrix.makeRotationZ(roll))
  target.multiply(scratch.matrix.makeScale(1 + amount * 0.5, 1 - amount, 1 + amount * 0.5))
  return target
}

/** Pieza colgada: rig × (desplazamiento por daño). */
export const writeOffsetMatrix = (
  target: Matrix4,
  rig: Matrix4,
  { pivot, rotation, shift }: PieceOffset,
  scratch: Scratch,
) => {
  target.copy(rig)
  target.multiply(
    scratch.matrix.makeTranslation(shift[0] + pivot[0], shift[1] + pivot[1], shift[2] + pivot[2]),
  )
  target.multiply(
    scratch.matrix.makeRotationFromQuaternion(setQuaternion(scratch.quaternion, rotation)),
  )
  target.multiply(scratch.matrix.makeTranslation(-pivot[0], -pivot[1], -pivot[2]))
  return target
}

/** Pieza volando: su cuerpo físico, con la geometría centrada en su centro de masas. */
export const writeBodyMatrix = (target: Matrix4, body: Body, center: Vec3, scratch: Scratch) => {
  const [x, y, z] = body.position
  target.makeRotationFromQuaternion(setQuaternion(scratch.quaternion, body.rotation))
  target.setPosition(x, y, z)
  target.multiply(scratch.matrix.makeTranslation(-center[0], -center[1], -center[2]))
  return target
}

/** Dulce, confeti o papelito de un golpe (estos encogen al desaparecer). */
export const writeParticleMatrix = (
  target: Matrix4,
  body: Pick<Body, 'position' | 'rotation'> & { readonly scale?: number },
  scratch: Scratch,
) =>
  target.compose(
    scratch.position.set(...body.position),
    setQuaternion(scratch.quaternion, body.rotation),
    scratch.scale.setScalar(body.scale ?? 1),
  )

/** Tira de flecos: base de la tira escalada (ancho, alto, alto) o colapsada si está rota. */
export const writeStripMatrix = (
  target: Matrix4,
  strip: FringeStrip,
  isHidden: boolean,
  scratch: Scratch,
) => {
  if (isHidden) return target.makeScale(0, 0, 0)
  const [x, y, z] = scratch.axes
  target.makeBasis(
    x.set(...strip.xAxis).multiplyScalar(strip.width),
    y.set(...strip.yAxis).multiplyScalar(strip.height),
    z.set(...strip.zAxis).multiplyScalar(strip.height),
  )
  return target.setPosition(...strip.position)
}
