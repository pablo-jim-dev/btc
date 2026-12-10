/**
 * Máscara de desgarro del papel de los conos. La misma fórmula corre en el shader (descarta el
 * papel y deja ver el cartón) y en la CPU (oculta los flecos que caen en el hueco).
 * Coordenadas: UV de `ConeGeometry` (u vuelta, 0.5 mira a la cámara; v 0 base → 1 punta).
 */
import { coneTAt } from './layout'

export type TearCenter = readonly [u: number, v: number]
export type NoiseSampler = (u: number, v: number) => number

export const TEAR = {
  /** Radio del agujero con el desgarro al máximo. */
  reach: 0.55,
  /** Escala: más estrecho alrededor que a lo largo (empieza como una raja). */
  scaleU: 3,
  scaleV: 1.2,
  noiseScale: 2,
  noiseAmount: 0.3,
  /** Ancho del borde de papel roto. */
  edge: 0.05,
} as const

/** Dónde se abre cada cono (índices de `layout`), como en los PNG de daño. */
export const CONE_TEAR_CENTERS: readonly TearCenter[] = [
  [0.52, coneTAt(0.728)],
  [0.47, coneTAt(0.68)],
  [0.54, coneTAt(0.84)],
  [0.5, coneTAt(0.712)],
  [0.46, coneTAt(0.696)],
]

export const tearRadius = (tear: number): number => tear * TEAR.reach

export const tearDistance = (
  u: number,
  v: number,
  center: TearCenter,
  tear: number,
  noise: NoiseSampler,
): number => {
  const offset = u - center[0]
  const du = offset - Math.floor(offset + 0.5)
  const dv = v - center[1]
  const roughness =
    (noise(u * TEAR.noiseScale, v * TEAR.noiseScale) - 0.5) *
    TEAR.noiseAmount *
    Math.min(1, tear * 3)
  return Math.hypot(du * TEAR.scaleU, dv * TEAR.scaleV) + roughness
}

export const isTorn = (
  u: number,
  v: number,
  center: TearCenter,
  tear: number,
  noise: NoiseSampler,
): boolean => tear > 0 && tearDistance(u, v, center, tear, noise) < tearRadius(tear)

const glsl = (value: number): string => (Number.isInteger(value) ? value.toFixed(1) : `${value}`)

/** Versión GLSL de `tearDistance` (mismas constantes). */
export const TEAR_GLSL = /* glsl */ `
float btcTearDistance(vec2 uv, vec2 center, float tear, sampler2D noiseMap) {
  float du = uv.x - center.x;
  du -= floor(du + 0.5);
  vec2 delta = vec2(du, uv.y - center.y) * vec2(${glsl(TEAR.scaleU)}, ${glsl(TEAR.scaleV)});
  float noise = texture2D(noiseMap, uv * ${glsl(TEAR.noiseScale)}).r;
  float rough = (noise - 0.5) * ${glsl(TEAR.noiseAmount)} * min(1.0, tear * 3.0);
  return length(delta) + rough;
}
`
