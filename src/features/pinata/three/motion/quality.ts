/**
 * Niveles de calidad del 3D. `PerformanceMonitor` baja un nivel cuando el frame rate cae; si ni
 * el más barato aguanta, se pide la piñata 2D (la red de seguridad del evento).
 */
export interface QualityTier {
  readonly name: 'high' | 'medium' | 'low'
  readonly maxDpr: number
  /** Parte de los flecos que se pintan (0..1). */
  readonly fringeRatio: number
  readonly candies: number
  readonly confetti: number
  /** Sombras de contacto: además, solo en desktop. */
  readonly hasShadows: boolean
}

export const QUALITY_TIERS: readonly [QualityTier, ...QualityTier[]] = [
  { name: 'high', maxDpr: 1.75, fringeRatio: 1, candies: 36, confetti: 200, hasShadows: true },
  { name: 'medium', maxDpr: 1.5, fringeRatio: 0.75, candies: 26, confetti: 120, hasShadows: false },
  { name: 'low', maxDpr: 1, fringeRatio: 0.5, candies: 16, confetti: 60, hasShadows: false },
]

/** Lo que se reserva para la rotura: la del nivel alto (los demás pintan menos). */
export const MAX_BURST_COUNTS = { candies: 36, confetti: 200 } as const

const LOWEST_TIER = QUALITY_TIERS.length - 1

export interface DeviceHints {
  readonly isDesktop: boolean
  /** `navigator.hardwareConcurrency` */
  readonly cores?: number
  /** `navigator.deviceMemory` (no existe en Safari ni Firefox). */
  readonly memoryGb?: number
}

export interface QualityState {
  readonly tier: number
  /** Cambios de sentido (bajar ↔ subir): tras `MAX_FLIPS` ya no se sube de nivel. */
  readonly flips: number
  readonly lastMove: 'up' | 'down' | null
  readonly shouldFallback: boolean
}

const MAX_FLIPS = 3

export type QualityEvent = 'decline' | 'incline'

const startTier = ({ isDesktop, cores, memoryGb }: DeviceHints): number => {
  if (isDesktop) return 0
  if ((cores ?? 4) <= 2 || (memoryGb ?? 4) <= 1) return 2
  if ((cores ?? 4) >= 6 && (memoryGb ?? 4) >= 4) return 0
  return 1
}

export const initialQuality = (hints: DeviceHints): QualityState => ({
  tier: startTier(hints),
  flips: 0,
  lastMove: null,
  shouldFallback: false,
})

const move = (state: QualityState, tier: number, direction: 'up' | 'down'): QualityState => ({
  ...state,
  tier,
  lastMove: direction,
  flips: state.lastMove !== null && state.lastMove !== direction ? state.flips + 1 : state.flips,
})

/**
 * Bajar siempre se puede (es la red de seguridad); subir, solo si hay margen y el frame rate no
 * ha ido y venido ya varias veces. Si nada cambia, devuelve el mismo estado.
 */
export const qualityReducer = (state: QualityState, event: QualityEvent): QualityState => {
  if (event === 'decline') {
    return state.tier < LOWEST_TIER
      ? move(state, state.tier + 1, 'down')
      : { ...state, shouldFallback: true }
  }
  return state.flips >= MAX_FLIPS || state.tier === 0 ? state : move(state, state.tier - 1, 'up')
}

/**
 * Límites de fps para `PerformanceMonitor`: por debajo del primero se degrada y por encima del
 * segundo se mejora. `refreshRate` es el máximo medido: con el navegador limitado a 30 fps (modo
 * ahorro de iOS) los límites bajan con él, para no castigar a quien pinta todo lo que le dejan.
 */
export const fpsBounds = (refreshRate: number): [number, number] => {
  const [lower, upper] = refreshRate > 90 ? [50, 90] : [40, 55]
  return [Math.min(lower, refreshRate * 0.7), Math.min(upper, refreshRate * 0.92)]
}
