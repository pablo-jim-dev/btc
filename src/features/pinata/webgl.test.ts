import { describe, expect, it, vi } from 'vitest'
import { isWebGLAvailable, probeWebGL } from './webgl'

const canvasWith = (context: unknown) => ({ getContext: vi.fn(() => context) })

describe('probeWebGL', () => {
  it('accepts a hardware WebGL2 context and frees it right away', () => {
    const loseContext = vi.fn()
    const canvas = canvasWith({ getExtension: () => ({ loseContext }) })

    expect(probeWebGL(() => canvas)).toBe(true)
    expect(canvas.getContext).toHaveBeenCalledWith(
      'webgl2',
      expect.objectContaining({ failIfMajorPerformanceCaveat: true }),
    )
    expect(loseContext).toHaveBeenCalled()
  })

  it('rejects browsers without WebGL2 (three needs it)', () => {
    expect(probeWebGL(() => canvasWith(null))).toBe(false)
  })

  it('rejects when creating the context throws', () => {
    const broken = {
      getContext: () => {
        throw new Error('blocked')
      },
    }

    expect(probeWebGL(() => broken)).toBe(false)
  })
})

describe('isWebGLAvailable', () => {
  it('says no in jsdom, which has no WebGL', () => {
    expect(isWebGLAvailable()).toBe(false)
  })
})
