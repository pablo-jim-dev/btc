import { damageFromHits } from '../damage'
import type { FallbackReason } from '../fallback'

/** Tamaños en los que se usa la piñata (Arena: móvil 176/272/282 px; bienvenida de desktop). */
export const LAB_SIZES = {
  mobile: { label: '176', className: 'w-44' },
  medium: { label: '272', className: 'w-68' },
  large: { label: '282', className: 'w-[17.625rem]' },
  desktop: { label: 'Desktop', className: 'w-[min(30rem,80vw)]' },
} as const

export type LabSize = keyof typeof LAB_SIZES

/** Umbrales de daño de cada etapa (ligero, medio, fuerte) y el máximo. */
const DAMAGE_STEPS = [0.15, 0.4, 0.75, 1] as const

export interface LabState {
  readonly hits: number
  readonly damage: number
  readonly broken: boolean
  readonly variant: '3d' | '2d'
  readonly size: LabSize
  /** Cambia para montar una piñata nueva (p. ej. ya rota, como al reanudar). */
  readonly generation: number
}

export type LabAction =
  | { type: 'hit' }
  | { type: 'damage-up' }
  | { type: 'break' }
  | { type: 'reset' }
  | { type: 'remount' }
  | { type: 'variant'; variant: LabState['variant'] }
  | { type: 'size'; size: LabSize }

export const INITIAL_LAB: LabState = {
  hits: 0,
  damage: 0,
  broken: false,
  variant: '3d',
  size: 'mobile',
  generation: 0,
}

const nextDamageStep = (damage: number) => DAMAGE_STEPS.find((step) => step > damage) ?? 1

export const labReducer = (state: LabState, action: LabAction): LabState => {
  switch (action.type) {
    case 'hit': {
      if (state.broken) return state
      const hits = state.hits + 1
      return { ...state, hits, damage: Math.max(state.damage, damageFromHits(hits)) }
    }
    case 'damage-up':
      return state.broken ? state : { ...state, damage: nextDamageStep(state.damage) }
    case 'break':
      return { ...state, broken: true }
    case 'reset':
      return { ...state, hits: 0, damage: 0, broken: false }
    case 'remount':
      return { ...state, generation: state.generation + 1 }
    case 'variant':
      return { ...state, variant: action.variant }
    case 'size':
      return { ...state, size: action.size }
  }
}

const FALLBACK_LABELS: Readonly<Record<FallbackReason, string>> = {
  'chunk-error': 'no cargó el 3D',
  'render-error': 'error al pintar',
  'context-lost': 'contexto WebGL perdido',
  'low-performance': 'rendimiento bajo',
}

interface RendererSignals {
  variant: LabState['variant']
  fallback: FallbackReason | null
  hasWebGL: boolean
  /** `VITE_PINATA_3D` (el interruptor de rollback). */
  isEnabled: boolean
}

/** Qué piñata se ve y, si es la 2D, por qué. */
export const describeRenderer = ({
  variant,
  fallback,
  hasWebGL,
  isEnabled,
}: RendererSignals): string => {
  if (variant === '2d') return '2D (elegida)'
  if (!isEnabled) return '2D (VITE_PINATA_3D=off)'
  if (fallback) return `2D (${FALLBACK_LABELS[fallback]})`
  return hasWebGL ? '3D' : '2D (sin WebGL)'
}
