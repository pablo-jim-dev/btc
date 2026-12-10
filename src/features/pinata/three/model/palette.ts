/**
 * Colores de la piñata medidos en los PNG del Figma (papel de china dorado, azul pizarra y rojo)
 * y de la iluminación del hero. Son colores de material 3D (sRGB), no tokens de la interfaz: los
 * dulces y el confeti sí reutilizan el dorado y el crema de `tokens.css`.
 */
import { CONE_LENGTH, STAR } from './layout'

export const PAPER = {
  gold: 0xd6a03c,
  blue: 0x666aa6,
  red: 0xb8442e,
  /** Cartón visto por dentro o por un desgarro. */
  inside: 0x6b4b30,
  /** Borde de papel roto. */
  tornEdge: 0xf2dfc2,
  cord: 0xc9a77a,
} as const

export type FringeColor = 'gold' | 'blue' | 'red'

export const FRINGE: Readonly<Record<FringeColor, number>> = {
  gold: 0xe2ad48,
  blue: 0x7076b8,
  red: 0xc4523a,
}

/** `--color-gold` y `--color-pale` de tokens.css, más rojo, azul y rosa de caramelo. */
export const CANDY_COLORS = [0xd8402e, 0xf1ba68, 0xffe2a8, 0x5b6bd6, 0xe86fa3] as const
export const CONFETTI_COLORS = [0xf1ba68, 0xd8402e, 0x6467a0, 0xffe2a8, 0xffad97] as const

export const LIGHT = {
  ambient: 0x4a2e1c,
  key: 0xffd9a8,
  rimRed: 0xff4530,
  rimBlue: 0x4f6dff,
  flash: 0xfff1db,
  /** `--color-ink`: las sombras se funden con el fondo. */
  shadow: 0x160f0e,
} as const

/** Límites de las bandas de los conos, en distancia al centro de la estrella (PNG intacto). */
const CONE_BANDS: readonly (readonly [number, FringeColor])[] = [
  [0.52, 'blue'],
  [0.84, 'gold'],
  [0.952, 'red'],
]

/** Banda de color de un cono según `t` (0 base → 1 punta). */
export const coneBand = (t: number): FringeColor => {
  const distance = STAR.coneBaseDistance + CONE_LENGTH * t
  return CONE_BANDS.find(([until]) => distance < until)?.[1] ?? 'gold'
}
