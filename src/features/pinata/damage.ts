import type { PinataStage } from '@/assets'

/**
 * Golpes con los que la piñata llega al máximo daño (una ronda normal da 100–240: se alcanza en la
 * primera mitad). Romperla solo ocurre al acabar el tiempo.
 */
export const FULL_DAMAGE_HITS = 60

type DamageStage = Exclude<PinataStage, 'broken'>

/** Daño mínimo (0..1) de cada etapa, de mayor a menor. */
const STAGES: ReadonlyArray<readonly [number, DamageStage]> = [
  [0.7, 'heavy'],
  [0.35, 'medium'],
  [0.08, 'light'],
]

export const damageFromHits = (hits: number): number =>
  Math.min(Math.max(hits / FULL_DAMAGE_HITS, 0), 1)

export const stageFromDamage = (damage: number): DamageStage =>
  STAGES.find(([from]) => damage >= from)?.[1] ?? 'intact'
