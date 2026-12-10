/** Números pseudoaleatorios con seed: la misma seed repite la misma rotura en cualquier equipo. */
export type Random = () => number

const GOLDEN_GAMMA = 0x6d2b79f5

/** mulberry32: rápido, 32 bits y suficiente para repartir piezas y confeti. */
export const createRandom = (seed: number): Random => {
  let state = seed >>> 0
  return () => {
    state = (state + GOLDEN_GAMMA) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}

export const range = (random: Random, min: number, max: number): number =>
  min + (max - min) * random()

export const pick = <T>(random: Random, items: readonly [T, ...T[]]): T =>
  items[Math.floor(random() * items.length)] ?? items[0]

/** Mezcla varios números en una seed (FNV-1a sobre sus 32 bits). */
export const hashSeed = (...values: readonly number[]): number =>
  values.reduce<number>(
    (hash, value) => Math.imul(hash ^ (value | 0), 0x01000193) >>> 0,
    0x811c9dc5,
  )
