/**
 * Lo que se escribe en la escena: en cada frame (piezas, partículas, flecos, destello, cámara)
 * y cuando cambia el daño (desgarros y flecos que faltan).
 */
import {
  Color,
  type Camera,
  type Group,
  type InstancedMesh,
  type Matrix4,
  type Mesh,
  type MeshBasicMaterial,
  type Object3D,
  type PointLight,
} from 'three'
import { PIECES } from '../model/layout'
import { CANDY_COLORS, CONFETTI_COLORS, FRINGE } from '../model/palette'
import { isTorn } from '../model/tear'
import { sampleNoise } from '../model/textures'
import type { ActorState } from '../motion/actor'
import type { Burst } from '../motion/burst'
import { cameraPose } from '../motion/camera'
import type { DamageLook } from '../motion/damageLook'
import { flashAt, framingAt, hitKick, hitLight, shakeAt } from '../motion/effects'
import type { QualityTier } from '../motion/quality'
import { type PieceOffset, rigAngles, rigPoint, rigRotation } from '../motion/rig'
import { type ParticlePose, sparkPoses } from '../motion/sparks'
import { type Vec3, ZERO } from '../motion/vec'
import {
  createScratch,
  type Scratch,
  writeBodyMatrix,
  writeOffsetMatrix,
  writeParticleMatrix,
  writeRigMatrix,
  writeStripMatrix,
} from './matrices'
import type { PinataResources } from './resources'

const FLASH_LIGHT = 40
const BREAK_GUST = 1.5
/** En cada golpe la luz va delante de la estrella (desde dentro no ilumina su cara visible). */
const HIT_LIGHT_POSITION: Vec3 = [0, 0.3, 1.6]

/** Objetos montados por React (los rellenan los refs). */
export interface SceneObjects {
  pieces: (Group | null)[]
  fringes: (InstancedMesh | null)[]
  cord: Mesh | null
  candies: InstancedMesh | null
  confetti: InstancedMesh | null
  glow: Mesh | null
  flash: PointLight | null
}

export const emptySceneObjects = (): SceneObjects => ({
  pieces: [],
  fringes: [],
  cord: null,
  candies: null,
  confetti: null,
  glow: null,
  flash: null,
})

export interface FrameScratch extends Scratch {
  readonly rig: Matrix4
  readonly cordRig: Matrix4
  readonly piece: Matrix4
  readonly color: Color
}

export const createFrameScratch = (): FrameScratch => {
  const base = createScratch()
  return {
    ...base,
    rig: base.matrix.clone(),
    cordRig: base.matrix.clone(),
    piece: base.matrix.clone(),
    color: new Color(),
  }
}

export interface FrameInput {
  readonly actor: ActorState
  readonly offsets: readonly PieceOffset[]
  readonly tier: QualityTier
  readonly isReducedMotion: boolean
}

const place = (object: Object3D | null, matrix: Matrix4) => {
  if (!object) return
  object.matrix.copy(matrix)
  object.matrixWorldNeedsUpdate = true
}

const placePieces = (objects: SceneObjects, input: FrameInput, scratch: FrameScratch) => {
  const { actor, offsets, isReducedMotion } = input
  const angles = rigAngles(actor.pendulum, actor.time, isReducedMotion)
  const rotation = rigRotation(angles)
  writeRigMatrix(scratch.cordRig, rotation, 0, scratch)
  place(objects.cord, scratch.cordRig)
  if (actor.burst) {
    actor.burst.pieces.forEach((body, index) => {
      const center = PIECES[index]?.center ?? [0, 0, 0]
      place(objects.pieces[index] ?? null, writeBodyMatrix(scratch.piece, body, center, scratch))
    })
    return
  }
  const squash = isReducedMotion ? 0 : actor.pendulum.squash
  writeRigMatrix(scratch.rig, rotation, squash, scratch, angles.roll)
  offsets.forEach((offset, index) => {
    place(
      objects.pieces[index] ?? null,
      writeOffsetMatrix(scratch.piece, scratch.rig, offset, scratch),
    )
  })
}

const placeParticles = (
  mesh: InstancedMesh | null,
  bodies: Burst['candies'] | readonly ParticlePose[] | undefined,
  limit: number,
  scratch: FrameScratch,
) => {
  if (!mesh) return
  mesh.visible = bodies !== undefined
  if (!bodies) return
  mesh.count = Math.min(limit, bodies.length)
  for (let index = 0; index < mesh.count; index += 1) {
    const body = bodies[index]
    if (body) mesh.setMatrixAt(index, writeParticleMatrix(scratch.piece, body, scratch))
  }
  mesh.instanceMatrix.needsUpdate = true
}

/** Tirón de cada golpe mientras cuelga; temblor fuerte al romperse. */
const cameraShake = ({ actor, isReducedMotion }: FrameInput, hitFlash: number): Vec3 => {
  if (isReducedMotion) return ZERO
  if (actor.sinceBreak === null) return hitKick(hitFlash, actor.time)
  return shakeAt(actor.sinceBreak)
}

const updateEffects = (
  objects: SceneObjects,
  resources: PinataResources,
  input: FrameInput,
  camera: Camera,
) => {
  const { actor, isReducedMotion } = input
  const sinceBreak = actor.sinceBreak
  const isHanging = sinceBreak === null
  const flash = isHanging || isReducedMotion ? 0 : flashAt(sinceBreak)
  const hitFlash = isHanging && !isReducedMotion ? actor.pendulum.flash : 0
  const gust = sinceBreak === null ? 0 : BREAK_GUST * Math.exp(-2 * sinceBreak)
  const { uniforms } = resources.fringe
  uniforms.uTime.value = isReducedMotion ? 0 : actor.time
  uniforms.uFlutter.value = isReducedMotion ? 0 : 1
  uniforms.uGust.value = actor.pendulum.gust + gust
  if (objects.glow) {
    objects.glow.visible = flash > 0
    objects.glow.scale.setScalar(0.8 + 2.6 * (1 - flash))
    objects.glow.position.set(...(actor.burst?.origin ?? [0, 0, 0]))
    ;(objects.glow.material as MeshBasicMaterial).opacity = flash
  }
  if (objects.flash) {
    objects.flash.intensity = FLASH_LIGHT * Math.max(flash, hitLight(hitFlash))
    objects.flash.position.set(...(isHanging ? HIT_LIGHT_POSITION : ZERO))
  }
  const pose = cameraPose(isHanging ? 0 : framingAt(sinceBreak), cameraShake(input, hitFlash))
  camera.position.set(...pose.position)
  camera.lookAt(...pose.target)
}

/** El confeti de la rotura o, mientras cuelga, los papelitos de los últimos golpes. */
const confettiOf = ({ actor, isReducedMotion }: FrameInput) => {
  if (actor.burst) return actor.burst.confetti
  if (actor.sparks.length === 0) return undefined
  const center = rigPoint(rigRotation(rigAngles(actor.pendulum, actor.time, isReducedMotion)), ZERO)
  return sparkPoses(actor.sparks, center)
}

export const renderFrame = (
  objects: SceneObjects,
  resources: PinataResources,
  camera: Camera,
  input: FrameInput,
  scratch: FrameScratch,
) => {
  placePieces(objects, input, scratch)
  placeParticles(objects.candies, input.actor.burst?.candies, input.tier.candies, scratch)
  placeParticles(objects.confetti, confettiOf(input), input.tier.confetti, scratch)
  updateEffects(objects, resources, input, camera)
}

/** Colores fijos de flecos, dulces y confeti (una vez, al montar). */
export const paintInstances = (
  objects: SceneObjects,
  resources: PinataResources,
  scratch: FrameScratch,
) => {
  resources.pieces.forEach((piece, index) => {
    const mesh = objects.fringes[index]
    if (!mesh) return
    piece.strips.forEach((strip, slot) =>
      mesh.setColorAt(slot, scratch.color.setHex(FRINGE[strip.color])),
    )
  })
  const paint = (mesh: InstancedMesh | null, palette: readonly number[]) => {
    if (!mesh) return
    for (let index = 0; index < mesh.instanceMatrix.count; index += 1) {
      mesh.setColorAt(index, scratch.color.setHex(palette[index % palette.length] ?? 0xffffff))
    }
  }
  paint(objects.candies, CANDY_COLORS)
  paint(objects.confetti, CONFETTI_COLORS)
}

/** Desgarros de los conos y flecos: los que caen en un desgarro desaparecen. */
export const applyDamage = (
  objects: SceneObjects,
  resources: PinataResources,
  look: DamageLook,
  fringeRatio: number,
  scratch: FrameScratch,
) => {
  const { noiseData, noiseSize } = resources.textures
  const noise = (u: number, v: number) => sampleNoise(noiseData, noiseSize, u, v)
  resources.pieces.forEach((piece, index) => {
    const spec = PIECES[index]
    const tear = spec?.kind === 'cone' ? (look.cones[spec.index]?.tear ?? 0) : 0
    if (piece.tear) piece.tear.uTear.value = tear
    const mesh = objects.fringes[index]
    if (!mesh) return
    const center = piece.tear?.uTearCenter.value
    piece.strips.forEach((strip, slot) => {
      const isHidden = Boolean(
        strip.coneUv &&
        center &&
        isTorn(strip.coneUv[0], strip.coneUv[1], [center.x, center.y], tear, noise),
      )
      mesh.setMatrixAt(slot, writeStripMatrix(scratch.piece, strip, isHidden, scratch))
    })
    mesh.count = Math.ceil(piece.strips.length * fringeRatio)
    mesh.instanceMatrix.needsUpdate = true
  })
}
