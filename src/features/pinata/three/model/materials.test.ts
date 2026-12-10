import {
  DataTexture,
  ShaderLib,
  type WebGLProgramParametersWithUniforms,
  type WebGLRenderer,
} from 'three'
import { describe, expect, it } from 'vitest'
import { createFringeMaterial, createPaperMaterial, injectShader } from './materials'

const standardShader = () =>
  ({
    uniforms: {},
    vertexShader: ShaderLib.standard.vertexShader,
    fragmentShader: ShaderLib.standard.fragmentShader,
  }) as unknown as WebGLProgramParametersWithUniforms

const compile = (material: {
  onBeforeCompile: (shader: WebGLProgramParametersWithUniforms, renderer: WebGLRenderer) => void
}) => {
  const shader = standardShader()
  material.onBeforeCompile(shader, {} as WebGLRenderer)
  return shader
}

const texture = new DataTexture(new Uint8Array(4), 1, 1)

describe('injectShader', () => {
  it('adds code after an anchor', () => {
    expect(injectShader('a\n#include <x>\nb', '#include <x>', 'code')).toBe(
      'a\n#include <x>\ncode\nb',
    )
  })

  it('fails loudly when three changes a chunk (the error boundary then shows the 2D piñata)', () => {
    expect(() => injectShader('nothing here', '#include <x>', 'code')).toThrow(/x/)
  })
})

describe('createPaperMaterial', () => {
  it('tears the paper and shows cardboard inside on the real three shaders', () => {
    const { material, uniforms } = createPaperMaterial({
      map: texture,
      noise: texture,
      tearCenter: [0.5, 0.6],
    })
    const shader = compile(material)

    expect(shader.fragmentShader).toContain('btcTearDistance')
    expect(shader.fragmentShader).toContain('discard')
    expect(shader.fragmentShader).toContain('gl_FrontFacing')
    expect(shader.vertexShader).toContain('vPaperUv = uv;')
    expect(shader.uniforms['uTear']).toBe(uniforms.uTear)
    expect(material.defines).toHaveProperty('BTC_TEAR')
  })

  it('skips the tear on pieces that never tear', () => {
    const { material } = createPaperMaterial({ noise: texture, vertexColors: true })

    expect(material.defines ?? {}).not.toHaveProperty('BTC_TEAR')
    expect(material.vertexColors).toBe(true)
    expect(material.customProgramCacheKey()).not.toBe(
      createPaperMaterial({
        noise: texture,
        tearCenter: [0.5, 0.5],
      }).material.customProgramCacheKey(),
    )
  })
})

describe('createFringeMaterial', () => {
  it('flutters the free end of every strip in the vertex shader', () => {
    const { material, uniforms } = createFringeMaterial(texture)
    const shader = compile(material)

    expect(shader.vertexShader).toContain('uGust')
    expect(shader.vertexShader).toMatch(/transformed\.z \+=/)
    expect(shader.uniforms['uTime']).toBe(uniforms.uTime)
    expect(material.alphaTest).toBeGreaterThan(0)
  })
})
