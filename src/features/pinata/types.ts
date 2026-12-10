import type { FallbackReason } from './fallback'

/** API única de la piñata: la comparten la variante 2D y la 3D. */
export interface PinataProps {
  /** 0 (intacta) .. 1 (a punto de romperse). */
  damage: number
  /** Cada cambio de valor es un golpe (nº de golpes, ≤ ~6/s). */
  hitSignal: number
  /** Rota: solo al acabar el tiempo, con independencia del daño. false → true es la explosión. */
  broken: boolean
  /** '3d' (por defecto) cae sola a la 2D si el equipo no puede con ella. */
  variant?: '3d' | '2d'
  /** Tamaño de la caja (la piñata es cuadrada). */
  className?: string
}

export interface Pinata3DProps extends Omit<PinataProps, 'variant'> {
  /** El 3D se rinde (contexto perdido, rendimiento bajo): se pasa a la 2D. */
  onFallback: (reason: FallbackReason) => void
}
