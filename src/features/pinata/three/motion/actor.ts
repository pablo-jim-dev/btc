/**
 * Estado de la piñata 3D en el tiempo: colgada (péndulo + golpes) → estallando (física a paso
 * fijo) → en reposo. Funciones puras: el componente solo avanza este estado y lo pinta.
 */
import {
  type Burst,
  type BurstCounts,
  createBurst,
  isBurstSettled,
  restingPoses,
  settleBurst,
  stepBurst,
} from './burst'
import { hitPendulum, type Pendulum, PENDULUM_AT_REST, stepPendulum } from './pendulum'
import { FIXED_STEP } from './physics'
import { MAX_BURST_COUNTS } from './quality'
import { hashSeed } from './random'
import { piecePoses, rigAngles, rigPoint, rigRotation } from './rig'
import { addSpark, ageSparks, type HitSpark } from './sparks'

export type ActorPhase = 'hanging' | 'bursting' | 'settled'

export interface ActorState {
  readonly phase: ActorPhase
  /** Segundos desde el montaje (vaivén y flecos). */
  readonly time: number
  readonly pendulum: Pendulum
  /** Último `hitSignal` recibido. */
  readonly hits: number
  /** Segundos desde la rotura; infinito si se montó rota o con movimiento reducido. */
  readonly sinceBreak: number | null
  readonly burst: Burst | null
  /** Pasos de física ya simulados desde la rotura. */
  readonly burstSteps: number
  /** Papelitos de los últimos golpes (solo colgada). */
  readonly sparks: readonly HitSpark[]
}

export interface ActorOptions {
  readonly isReducedMotion: boolean
  /** Dulces y confeti que se simulan al romperse: los que pinta la calidad actual. */
  readonly burstCounts: BurstCounts
}

const BREAK_SEED = 2026
const MAX_FRAME = 0.1
/** Si algo no llega a reposar (no debería), se da por terminada la rotura. */
const MAX_BURST_SECONDS = 8
const MAX_BATCH_STRENGTH = 1.6

/** La seed sale de la puntuación: la misma partida rompe siempre igual. */
const breakSeed = (hits: number): number => hashSeed(BREAK_SEED, hits)

const HANGING: Omit<ActorState, 'hits'> = {
  phase: 'hanging',
  time: 0,
  pendulum: PENDULUM_AT_REST,
  sinceBreak: null,
  burst: null,
  burstSteps: 0,
  sparks: [],
}

const restingBurst = (hits: number): Burst =>
  settleBurst(
    createBurst({
      seed: breakSeed(hits),
      poses: restingPoses(),
      origin: [0, 0, 0],
      counts: MAX_BURST_COUNTS,
    }),
  )

export const createActor = ({ hits, isBroken }: { hits: number; isBroken: boolean }): ActorState =>
  isBroken
    ? {
        ...HANGING,
        hits,
        phase: 'settled',
        burst: restingBurst(hits),
        sinceBreak: Number.POSITIVE_INFINITY,
      }
    : { ...HANGING, hits }

export const receiveHits = (state: ActorState, hits: number, options: ActorOptions): ActorState => {
  if (hits === state.hits) return state
  if (hits < state.hits || state.phase !== 'hanging' || options.isReducedMotion) {
    return { ...state, hits }
  }
  const strength = Math.min(MAX_BATCH_STRENGTH, 1 + (hits - state.hits - 1) * 0.3)
  return {
    ...state,
    hits,
    pendulum: hitPendulum(state.pendulum, hits, strength),
    sparks: addSpark(state.sparks, hits, strength),
  }
}

export const breakActor = (state: ActorState, options: ActorOptions): ActorState => {
  if (state.phase !== 'hanging') return state
  if (options.isReducedMotion) {
    return {
      ...state,
      phase: 'settled',
      burst: restingBurst(state.hits),
      sinceBreak: Number.POSITIVE_INFINITY,
      sparks: [],
    }
  }
  const angles = rigAngles(state.pendulum, state.time, false)
  const burst = createBurst({
    seed: breakSeed(state.hits),
    poses: piecePoses(angles),
    origin: rigPoint(rigRotation(angles), [0, 0, 0]),
    counts: options.burstCounts,
  })
  return { ...state, phase: 'bursting', burst, sinceBreak: 0, burstSteps: 0, sparks: [] }
}

/** Vuelve a colgarla entera (reset del laboratorio). */
export const repairActor = (state: ActorState): ActorState => ({
  ...HANGING,
  hits: state.hits,
  time: state.time,
})

const advanceBurst = (state: ActorState, sinceBreak: number): ActorState => {
  if (!state.burst) return state
  const targetSteps = Math.floor(sinceBreak / FIXED_STEP + 1e-6)
  let burst = state.burst
  for (let step = state.burstSteps; step < targetSteps && !isBurstSettled(burst); step += 1) {
    burst = stepBurst(burst, FIXED_STEP)
  }
  const isDone = isBurstSettled(burst) || sinceBreak > MAX_BURST_SECONDS
  return {
    ...state,
    burst,
    sinceBreak,
    burstSteps: targetSteps,
    phase: isDone ? 'settled' : 'bursting',
  }
}

export const advanceActor = (state: ActorState, dt: number, options: ActorOptions): ActorState => {
  const frame = Math.min(Math.max(dt, 0), MAX_FRAME)
  const moved: ActorState = {
    ...state,
    time: state.time + frame,
    pendulum: options.isReducedMotion ? state.pendulum : stepPendulum(state.pendulum, frame),
    sparks: state.sparks.length === 0 ? state.sparks : ageSparks(state.sparks, frame),
  }
  if (state.sinceBreak === null) return moved
  const sinceBreak = state.sinceBreak + frame
  return state.phase === 'bursting' ? advanceBurst(moved, sinceBreak) : { ...moved, sinceBreak }
}
