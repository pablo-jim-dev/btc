import type { PinataStage } from '@/assets'

/** Golpes con los que la piñata llega al máximo daño. Romperla solo ocurre al acabar el tiempo. */
export const FULL_DAMAGE_HITS = 100

type DamageStage = Exclude<PinataStage, 'broken'>

/** Daño mínimo (0..1) de cada etapa, de mayor a menor. */
const STAGES: ReadonlyArray<readonly [number, DamageStage]> = [
  [0.75, 'heavy'],
  [0.4, 'medium'],
  [0.15, 'light'],
]

export const damageFromHits = (hits: number): number =>
  Math.min(Math.max(hits / FULL_DAMAGE_HITS, 0), 1)

export const stageFromDamage = (damage: number): DamageStage =>
  STAGES.find(([from]) => damage >= from)?.[1] ?? 'intact'
