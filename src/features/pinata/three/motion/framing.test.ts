import { describe, expect, it } from 'vitest'
import { createCordGeometry } from '../model/geometry'
import { CONE_COUNT, CONE_LENGTH, coneAxis, STAR } from '../model/layout'
import { BURST_ARENA } from './burst'
import { CAMERA, CANVAS_OVERSCAN, type CameraPose } from './camera'
import { MAX_SWING } from './pendulum'
import { rigPoint, rigRotation } from './rig'

/** Semiancho visible (unidades) en el plano de la estrella: el del canvas y el de su caja. */
const canvasHalfWidth =
  Math.abs(CAMERA.hanging.position[2]) * Math.tan((CAMERA.fov * Math.PI) / 360)
const boxHalfWidth = canvasHalfWidth / CANVAS_OVERSCAN
/** Vaivén de reposo máximo (`idleSway`) y lo que sobresalen los flecos de las puntas. */
const IDLE_SWING = 0.047
const FRINGE_MARGIN = 0.07

/** Lo que sobresale un cono de su centro (el de masas está hacia la base). */
const PIECE_REACH = CONE_LENGTH * 0.6

const halfWidthAt = ({ position, target }: CameraPose) =>
  Math.hypot(...position.map((value, axis) => value - (target[axis] ?? 0))) *
  Math.tan((CAMERA.fov * Math.PI) / 360)

const tips = Array.from({ length: CONE_COUNT }, (_, index) => coneAxis(index))

describe('framing of the hanging piñata', () => {
  it('fills its box like the 2D image does (≈84 % of the width)', () => {
    const widest = Math.max(...tips.map(([x]) => Math.abs(x))) * STAR.tipRadius

    expect(widest / boxHalfWidth).toBeGreaterThan(0.8)
    expect(widest / boxHalfWidth).toBeLessThan(0.9)
  })

  it('fades the cord out at the top of its box, like the PNG (no cord over the text above)', () => {
    const cord = createCordGeometry()
    const positions = cord.getAttribute('position')
    const colors = cord.getAttribute('color')
    const boxTop = CAMERA.hanging.target[1] + boxHalfWidth
    const vertices = Array.from({ length: positions.count }, (_, index) => ({
      y: positions.getY(index),
      alpha: colors.getW(index),
    }))
    const lowest = vertices.reduce((low, vertex) => (vertex.y < low.y ? vertex : low))

    expect(colors.itemSize).toBe(4)
    expect(lowest.alpha).toBe(1)
    expect(vertices.filter((vertex) => vertex.alpha > 0 && vertex.y >= boxTop)).toEqual([])
  })

  it('never swings out of its canvas, however hard it is hit', () => {
    const swung = rigRotation({ swing: MAX_SWING + IDLE_SWING, tilt: 0, twist: 0 })
    const reach = Math.max(...tips.map((tip) => Math.abs(rigPoint(swung, tip)[0])))

    expect(reach + FRINGE_MARGIN).toBeLessThan(canvasHalfWidth)
  })

  it('lands the remains inside the canvas once the camera looks at the floor', () => {
    expect(BURST_ARENA.halfWidth + PIECE_REACH).toBeLessThan(halfWidthAt(CAMERA.floor))
  })

  it('keeps the flying pieces from coming at the camera', () => {
    expect(BURST_ARENA.zMax).toBeLessThanOrEqual(0.5)
  })
})
