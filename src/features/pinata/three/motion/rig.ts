/** La piñata cuelga de un gancho por encima del encuadre y gira a su alrededor. */
import { coneAxis, PIECES, type PieceSpec, shardDirection, STAR } from '../model/layout'
import type { PiecePose } from './burst'
import type { DamageLook } from './damageLook'
import { idleSway, type Pendulum } from './pendulum'
import {
  add,
  IDENTITY_QUAT,
  quatFromAxisAngle,
  quatMultiply,
  type Quat,
  rotate,
  scale,
  sub,
  type Vec3,
  ZERO,
} from './vec'

/** Gancho del cordel (fuera de cuadro). */
export const PIVOT: Vec3 = [0, 3.2, 0]

export interface RigAngles {
  readonly swing: number
  readonly tilt: number
  readonly twist: number
  /** Sacudida del golpe sobre el centro de la estrella (no sobre el gancho). */
  readonly roll: number
}

const STILL: RigAngles = { swing: 0, tilt: 0, twist: 0, roll: 0 }

/** Ángulos del péndulo más el vaivén de reposo (nada con movimiento reducido). */
export const rigAngles = (
  pendulum: Pendulum,
  time: number,
  isReducedMotion: boolean,
): RigAngles => {
  if (isReducedMotion) return STILL
  const idle = idleSway(time)
  return {
    swing: pendulum.swing + idle.swing,
    tilt: pendulum.tilt + idle.tilt,
    twist: pendulum.twist + idle.twist,
    roll: pendulum.roll,
  }
}

/** Balanceo en el plano de la pantalla, cabeceo hacia la cámara y giro sobre el cordel. */
export const rigRotation = ({
  swing,
  tilt,
  twist,
}: Pick<RigAngles, 'swing' | 'tilt' | 'twist'>): Quat => {
  if (swing === 0 && tilt === 0 && twist === 0) return [0, 0, 0, 1]
  return quatMultiply(
    quatMultiply(quatFromAxisAngle([0, 0, 1], swing), quatFromAxisAngle([1, 0, 0], tilt)),
    quatFromAxisAngle([0, 1, 0], twist),
  )
}

/** Un punto del espacio estrella, colgado del gancho. */
export const rigPoint = (rotation: Quat, point: Vec3): Vec3 =>
  add(PIVOT, rotate(rotation, sub(point, PIVOT)))

/** Sacudida: giro en el plano de la pantalla sobre el centro de la estrella (el origen). */
export const rollRotation = (roll: number): Quat =>
  roll === 0 ? IDENTITY_QUAT : quatFromAxisAngle([0, 0, 1], roll)

export const piecePoses = (angles: RigAngles): readonly PiecePose[] => {
  const hanging = rigRotation(angles)
  const jolt = rollRotation(angles.roll)
  const rotation = quatMultiply(hanging, jolt)
  return PIECES.map((piece) => ({
    center: rigPoint(hanging, rotate(jolt, piece.center)),
    rotation,
  }))
}

/** Desplazamiento de una pieza por el daño: giro alrededor de `pivot` y luego `shift`. */
export interface PieceOffset {
  readonly pivot: Vec3
  readonly rotation: Quat
  readonly shift: Vec3
}

const NO_OFFSET: PieceOffset = { pivot: ZERO, rotation: IDENTITY_QUAT, shift: ZERO }
/** Radianes que cae la punta de un cono suelto del todo, y cuánto se sale hacia la cámara. */
const CONE_DROOP = 0.14
const CONE_TILT = 0.12
const CONE_PULL = 0.03
const SHARD_GAP = 0.05

const coneOffset = (index: number, loosen: number): PieceOffset => {
  if (loosen === 0) return NO_OFFSET
  const [x, y] = coneAxis(index)
  // La punta baja: el giro en Z va hacia el lado contrario al que apunta el cono.
  const droop = Math.abs(x) < 1e-6 ? 0 : -Math.sign(x) * CONE_DROOP * loosen
  return {
    pivot: scale(coneAxis(index), STAR.coreRadius * 0.9),
    rotation: quatMultiply(
      quatFromAxisAngle([0, 0, 1], droop),
      quatFromAxisAngle([-y, x, 0], -CONE_TILT * loosen),
    ),
    shift: scale(coneAxis(index), CONE_PULL * loosen),
  }
}

export const pieceOffset = (piece: PieceSpec, look: DamageLook): PieceOffset => {
  if (piece.kind === 'cone') return coneOffset(piece.index, look.cones[piece.index]?.loosen ?? 0)
  if (piece.kind === 'shard' && look.coreGap > 0) {
    return { ...NO_OFFSET, shift: scale(shardDirection(piece.index), SHARD_GAP * look.coreGap) }
  }
  return NO_OFFSET
}

export const offsetPoint = ({ pivot, rotation, shift }: PieceOffset, point: Vec3): Vec3 =>
  add(add(pivot, rotate(rotation, sub(point, pivot))), shift)
