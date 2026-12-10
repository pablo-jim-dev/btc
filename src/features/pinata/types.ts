/** API única de la piñata: la comparten la variante 2D y la 3D (punto 1.4). */
export interface PinataProps {
  /** 0 (intacta) .. 1 (a punto de romperse). */
  damage: number
  /** Cada cambio de valor es un golpe. */
  hitSignal: number
  /** Rota: solo al acabar el tiempo, con independencia del daño. */
  broken: boolean
  variant?: '3d' | '2d'
  /** Tamaño de la caja (la piñata es cuadrada). */
  className?: string
}
