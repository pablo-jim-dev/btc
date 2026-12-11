/**
 * Daño progresivo como en los PNG del Figma: primero se agrieta y se abre el cono de abajo a la
 * derecha (leve → media) y en la avanzada se rasgan los de la izquierda y se agrieta el núcleo.
 * Todo crece de forma continua con el daño (0..1); nunca rompe la piñata.
 */
import { CONE_COUNT } from '../model/layout'

export interface PieceDamage {
  /** 0..1: tamaño del desgarro del papel (deja ver el cartón). */
  readonly tear: number
  /** 0..1: cuánto se descuelga el cono. */
  readonly loosen: number
}

export interface DamageLook {
  readonly cones: readonly PieceDamage[]
  /** 0..1: separación entre los gajos del núcleo (la grieta). */
  readonly coreGap: number
}

interface Wound {
  readonly from: number
  readonly to: number
  readonly max: number
}

/** Índices: 0 arriba, 1 izquierda, 2 abajo izquierda, 3 abajo derecha, 4 derecha. */
const CONE_WOUNDS: readonly Wound[] = [
  { from: 0.85, to: 1, max: 0.35 },
  { from: 0.4, to: 0.9, max: 1 },
  { from: 0.6, to: 1, max: 0.8 },
  // Empieza casi con el primer golpe: el daño se tiene que ver desde el principio.
  { from: 0.04, to: 0.45, max: 1 },
  { from: 0.75, to: 1, max: 0.5 },
]
const CORE_WOUND: Wound = { from: 0.5, to: 1, max: 1 }

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value))

const progress = (damage: number, wound: Wound): number =>
  clamp01((damage - wound.from) / (wound.to - wound.from)) * wound.max

export const damageLook = (damage: number): DamageLook => {
  const amount = clamp01(damage)
  return {
    cones: Array.from({ length: CONE_COUNT }, (_, index) => {
      const wound = CONE_WOUNDS[index] ?? CORE_WOUND
      const tear = progress(amount, wound)
      return { tear, loosen: tear }
    }),
    coreGap: progress(amount, CORE_WOUND),
  }
}
