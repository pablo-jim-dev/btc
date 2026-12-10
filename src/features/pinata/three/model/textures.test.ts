import { describe, expect, it } from 'vitest'
import {
  createTextures,
  glowPixels,
  paperPixels,
  sampleNoise,
  stripPixels,
  valueNoise,
} from './textures'

const alphaAt = (pixels: Uint8Array, width: number, x: number, y: number) =>
  pixels[(y * width + x) * 4 + 3]

describe('valueNoise', () => {
  it('is deterministic, smooth and in [0, 1]', () => {
    const noise = valueNoise(16, 3)

    expect(valueNoise(16, 3)).toEqual(noise)
    expect(Math.min(...noise)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...noise)).toBeLessThanOrEqual(1)
    const neighbours = Math.abs((noise[0] ?? 0) - (noise[1] ?? 0))
    expect(neighbours).toBeLessThan(0.5)
  })

  it('samples with wrap-around and bilinear blending', () => {
    const noise = valueNoise(16, 3)

    expect(sampleNoise(noise, 16, 0.25, 0.75)).toBeCloseTo(sampleNoise(noise, 16, 1.25, -0.25))
    const value = sampleNoise(noise, 16, 0.31, 0.62)
    expect(value).toBeGreaterThanOrEqual(0)
    expect(value).toBeLessThanOrEqual(1)
  })
})

describe('pixel generators', () => {
  it('paints the cone paper opaque, with the bands of the Figma piñata', () => {
    const pixels = paperPixels(16, 64)

    expect(pixels).toHaveLength(16 * 64 * 4)
    expect(alphaAt(pixels, 16, 3, 10)).toBe(255)
    const blueRow = (10 * 16 + 3) * 4
    const goldRow = (45 * 16 + 3) * 4
    expect(pixels[blueRow + 2]).toBeGreaterThan(pixels[blueRow] ?? 255)
    expect(pixels[goldRow]).toBeGreaterThan(pixels[goldRow + 2] ?? 255)
  })

  it('cuts the fringe strip into tongues hanging from a solid band', () => {
    const width = 32
    const pixels = stripPixels(width, 32)
    const attached = Array.from({ length: width }, (_, x) => alphaAt(pixels, width, x, 31))
    const free = Array.from({ length: width }, (_, x) => alphaAt(pixels, width, x, 4))

    expect(attached.every((alpha) => alpha === 255)).toBe(true)
    expect(free.some((alpha) => alpha === 0)).toBe(true)
    expect(free.some((alpha) => alpha === 255)).toBe(true)
  })

  it('makes a round glow for the flash', () => {
    const pixels = glowPixels(16)

    expect(alphaAt(pixels, 16, 8, 8)).toBeGreaterThan(200)
    expect(alphaAt(pixels, 16, 0, 0)).toBe(0)
  })
})

describe('createTextures', () => {
  it('builds every texture once and frees them together', () => {
    const textures = createTextures()

    expect(textures.paper.image.width).toBeGreaterThan(0)
    expect(textures.noiseData.length).toBe(textures.noise.image.width ** 2)
    expect(() => textures.dispose()).not.toThrow()
  })
})
