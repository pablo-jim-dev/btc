import { describe, expect, it } from 'vitest'
import { motionEvent } from '@/test/motion'
import {
  HIT_THRESHOLD,
  hasMotionData,
  INITIAL_SHAKE,
  MIN_HIT_INTERVAL_MS,
  registerMotion,
} from './shake'

const linear = (x: number, y = 0, z = 0) => motionEvent({ acceleration: { x, y, z } })
const withGravity = (x: number, y: number, z: number) =>
  motionEvent({ accelerationIncludingGravity: { x, y, z } })

/** Aplica muestras separadas `stepMs` entre sí. */
const run = (events: readonly DeviceMotionEvent[], stepMs = MIN_HIT_INTERVAL_MS) =>
  events.reduce((state, event, i) => registerMotion(state, event, i * stepMs), INITIAL_SHAKE)

describe('registerMotion', () => {
  it('counts one hit for a peak that lasts several samples', () => {
    expect(run([linear(20), linear(22), linear(18)]).hits).toBe(1)
  })

  it('counts again once the movement falls back', () => {
    expect(run([linear(20), linear(1), linear(20), linear(1), linear(20)]).hits).toBe(3)
  })

  it('does not rearm while the movement keeps pushing the same way', () => {
    expect(run([linear(20), linear(10), linear(20)]).hits).toBe(1)
  })

  it('does not rearm on a turn of less than 90 degrees', () => {
    expect(run([linear(20), linear(14, 14), linear(0, 20)]).hits).toBe(1)
  })

  // iPhone real (2026-12-10): agitar fuerte daba 7 golpes en 40 s. Al agitar con la muñeca el
  // móvil gira y la aceleración centrípeta no deja que el módulo baje del umbral de rearme.
  it('counts every stroke of a hard shake whose magnitude never drops', () => {
    const strokes = Array.from({ length: 8 }, (_, i) => linear(9, i % 2 === 0 ? 18 : -18))

    expect(run(strokes).hits).toBe(8)
  })

  it('counts a firm wrist shake (calibrated on a real iPhone)', () => {
    expect(HIT_THRESHOLD).toBeLessThanOrEqual(10)
    expect(run([linear(10.5), linear(-10.5)]).hits).toBe(2)
  })

  it('ignores a second peak that arrives too soon', () => {
    const events = [linear(20), linear(0), linear(20)]

    expect(run(events, MIN_HIT_INTERVAL_MS / 4).hits).toBe(1)
  })

  it('ignores the noise of holding the phone', () => {
    expect(run([linear(2), linear(-3, 1, 1), linear(5)]).hits).toBe(0)
  })

  it('uses the magnitude, so opposite axes do not cancel out', () => {
    expect(run([linear(10, -10, 0)]).hits).toBe(1)
  })

  it('never counts a phone resting with only gravity', () => {
    const rest = Array.from({ length: 20 }, () => withGravity(0, 0, 9.81))

    expect(run(rest).hits).toBe(0)
  })

  it('falls back to accelerationIncludingGravity when acceleration is missing', () => {
    const shaken = [
      withGravity(0, 9.81, 0),
      withGravity(25, 9.81, 0),
      withGravity(0, 9.81, 0),
      withGravity(-25, 9.81, 0),
    ]

    expect(run(shaken).hits).toBe(2)
  })

  it('treats an acceleration with every axis null as missing', () => {
    const event = (x: number) =>
      motionEvent({
        acceleration: { x: null, y: null, z: null },
        accelerationIncludingGravity: { x, y: 0, z: 9.81 },
      })

    expect(run([event(0), event(30)]).hits).toBe(1)
  })

  it('leaves the state untouched for an event without data', () => {
    expect(registerMotion(INITIAL_SHAKE, motionEvent(), 0)).toBe(INITIAL_SHAKE)
  })

  it('never mutates the previous state', () => {
    const before = { ...INITIAL_SHAKE }

    registerMotion(INITIAL_SHAKE, linear(30), 0)

    expect(INITIAL_SHAKE).toEqual(before)
  })
})

describe('hasMotionData', () => {
  it.each([
    ['linear acceleration', linear(0), true],
    ['gravity only', withGravity(0, 0, 9.81), true],
    ['an empty event', motionEvent(), false],
    ['null axes', motionEvent({ acceleration: { x: null, y: null, z: null } }), false],
  ])('detects %s', (_label, event, expected) => {
    expect(hasMotionData(event)).toBe(expected)
  })
})
