import { describe, expect, it } from 'vitest'
import { CAMERA, cameraPose } from './camera'

describe('cameraPose', () => {
  it('frames the hanging piñata, then the floor with the remains', () => {
    expect(cameraPose(0, [0, 0, 0])).toEqual(CAMERA.hanging)
    expect(cameraPose(1, [0, 0, 0])).toEqual(CAMERA.floor)
    expect(cameraPose(0.5, [0, 0, 0]).position[1]).toBeGreaterThan(CAMERA.hanging.position[1])
  })

  it('shakes camera and target together', () => {
    const shaken = cameraPose(0, [0.1, 0, 0])

    expect(shaken.position[0]).toBeCloseTo(CAMERA.hanging.position[0] + 0.1)
    expect(shaken.target[0]).toBeCloseTo(CAMERA.hanging.target[0] + 0.1)
  })
})
