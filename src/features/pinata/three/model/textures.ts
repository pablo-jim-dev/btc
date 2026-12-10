/**
 * Texturas generadas en código (sin descargas): papel de los conos con sus bandas y filas de
 * flecos, tira de flecos recortada, ruido para los desgarros y el halo del destello.
 */
import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
} from 'three'
import { createRandom } from '../motion/random'
import { coneBand, PAPER } from './palette'

const NOISE_SIZE = 64
const PAPER_SIZE = { width: 128, height: 256 } as const
const STRIP_SIZE = 32
const GLOW_SIZE = 64
/** Alto de cada fila de flecos sobre el cono (en v). */
const ROW = 0.055
const SLIT_EVERY = 4
const STRIP_TONGUES = 4

const smooth = (t: number): number => t * t * (3 - 2 * t)

const latticeNoise = (size: number, cells: number, seed: number): Float32Array => {
  const random = createRandom(seed)
  const lattice = Float32Array.from({ length: cells * cells }, () => random())
  const at = (x: number, y: number) => lattice[((y % cells) * cells + (x % cells)) | 0] ?? 0
  return Float32Array.from({ length: size * size }, (_, index) => {
    const fx = ((index % size) / size) * cells
    const fy = (Math.floor(index / size) / size) * cells
    const [x0, y0] = [Math.floor(fx), Math.floor(fy)]
    const [tx, ty] = [smooth(fx - x0), smooth(fy - y0)]
    const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * tx
    const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * tx
    return top + (bottom - top) * ty
  })
}

/** Ruido de valor suave y repetible (dos octavas) en [0, 1]. */
export const valueNoise = (size: number, seed: number): Float32Array => {
  const coarse = latticeNoise(size, 8, seed)
  const fine = latticeNoise(size, 16, seed + 1)
  return coarse.map((value, index) => value * 0.65 + (fine[index] ?? 0) * 0.35)
}

/** Lectura bilineal con repetición, como `texture2D` con LinearFilter y RepeatWrapping. */
export const sampleNoise = (noise: Float32Array, size: number, u: number, v: number): number => {
  const x = u * size - 0.5
  const y = v * size - 0.5
  const [x0, y0] = [Math.floor(x), Math.floor(y)]
  const wrap = (value: number) => ((value % size) + size) % size
  const at = (px: number, py: number) => noise[wrap(py) * size + wrap(px)] ?? 0
  const [tx, ty] = [x - x0, y - y0]
  const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * tx
  const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * tx
  return top + (bottom - top) * ty
}

const rgb = (hex: number): readonly [number, number, number] => [
  (hex >> 16) & 255,
  (hex >> 8) & 255,
  hex & 255,
]

const fill = (
  width: number,
  height: number,
  pixel: (x: number, y: number) => readonly [number, number, number, number],
): Uint8Array => {
  const data = new Uint8Array(width * height * 4)
  for (let index = 0; index < width * height; index += 1) {
    data.set(pixel(index % width, Math.floor(index / width)), index * 4)
  }
  return data
}

const clampByte = (value: number): number => Math.max(0, Math.min(255, Math.round(value)))

/** Papel del cono: bandas (azul, dorado, rojo, punta dorada) y filas de flecos solapadas. */
export const paperPixels = (width: number, height: number, seed = 5): Uint8Array => {
  const random = createRandom(seed)
  const grain = Float32Array.from({ length: width * height }, () => 0.96 + random() * 0.08)
  return fill(width, height, (x, y) => {
    const v = (y + 0.5) / height
    const row = Math.floor(v / ROW)
    const f = v / ROW - row
    const isSlit = f < 0.75 && (x + row * 3) % SLIT_EVERY === 0
    const shade = (0.66 + 0.34 * (1 - f) ** 0.7) * (isSlit ? 0.72 : 1) * (grain[y * width + x] ?? 1)
    const [r, g, b] = rgb(PAPER[coneBand(v)])
    return [clampByte(r * shade), clampByte(g * shade), clampByte(b * shade), 255]
  })
}

/** Tira de flecos (gris: la tiñe el color de cada instancia). Arriba pegada, abajo lenguas. */
export const stripPixels = (width: number, height: number, seed = 11): Uint8Array => {
  const random = createRandom(seed)
  const tongueWidth = width / STRIP_TONGUES
  const tongues = Array.from({ length: STRIP_TONGUES }, () => ({
    end: Math.floor(random() * height * 0.15),
    tone: 0.92 + random() * 0.16,
  }))
  return fill(width, height, (x, y) => {
    const tongue = tongues[Math.floor(x / tongueWidth)] ?? { end: 0, tone: 1 }
    const isAttached = y >= height * 0.7
    const isGap = x % tongueWidth < 2 || y < tongue.end
    const alpha = isAttached || !isGap ? 255 : 0
    const gray = clampByte(255 * (0.74 + 0.26 * (1 - y / height)) * tongue.tone)
    return [gray, gray, gray, alpha]
  })
}

/** Halo radial blanco para el destello de la rotura. */
export const glowPixels = (size: number): Uint8Array =>
  fill(size, size, (x, y) => {
    const distance = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / (size / 2)
    return [255, 255, 255, clampByte(255 * Math.max(0, 1 - distance) ** 2)]
  })

const toTexture = (data: Uint8Array, width: number, height: number, isColor: boolean) => {
  const texture = new DataTexture(data, width, height, RGBAFormat)
  texture.colorSpace = isColor ? SRGBColorSpace : texture.colorSpace
  texture.magFilter = LinearFilter
  texture.minFilter = isColor ? LinearMipmapLinearFilter : LinearFilter
  texture.generateMipmaps = isColor
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.needsUpdate = true
  return texture
}

export interface PinataTextures {
  readonly paper: DataTexture
  readonly strip: DataTexture
  readonly noise: DataTexture
  readonly glow: DataTexture
  /** Los valores del ruido, para la misma máscara de desgarro en la CPU. */
  readonly noiseData: Float32Array
  readonly noiseSize: number
  readonly dispose: () => void
}

export const createTextures = (): PinataTextures => {
  const noiseData = valueNoise(NOISE_SIZE, 17)
  const noiseBytes = fill(NOISE_SIZE, NOISE_SIZE, (x, y) => {
    const value = clampByte((noiseData[y * NOISE_SIZE + x] ?? 0) * 255)
    return [value, value, value, 255]
  })
  const textures = {
    paper: toTexture(
      paperPixels(PAPER_SIZE.width, PAPER_SIZE.height),
      PAPER_SIZE.width,
      PAPER_SIZE.height,
      true,
    ),
    strip: toTexture(stripPixels(STRIP_SIZE, STRIP_SIZE), STRIP_SIZE, STRIP_SIZE, true),
    noise: toTexture(noiseBytes, NOISE_SIZE, NOISE_SIZE, false),
    glow: toTexture(glowPixels(GLOW_SIZE), GLOW_SIZE, GLOW_SIZE, false),
  }
  return {
    ...textures,
    noiseData,
    noiseSize: NOISE_SIZE,
    dispose: () => Object.values(textures).forEach((texture) => texture.dispose()),
  }
}
