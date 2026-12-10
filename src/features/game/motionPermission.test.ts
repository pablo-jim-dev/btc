import { describe, expect, it, vi } from 'vitest'
import { emitMotion, motionEvent, stubMotionPermission } from '@/test/motion'
import { requestMotionAccess, SENSOR_PROBE_MS } from './motionPermission'

const STILL = { x: 0, y: 0, z: 0 }

describe('requestMotionAccess', () => {
  it('reports browsers without motion events', async () => {
    vi.stubGlobal('DeviceMotionEvent', undefined)

    await expect(requestMotionAccess()).resolves.toBe('unsupported')
  })

  it('asks iOS for permission synchronously, inside the user gesture', () => {
    vi.useFakeTimers()
    const requestPermission = stubMotionPermission('granted')

    void requestMotionAccess()

    expect(requestPermission).toHaveBeenCalledOnce()
  })

  it.each([['denied' as const], [new DOMException('gesture', 'NotAllowedError')]])(
    'reports a rejected permission (%s)',
    async (answer) => {
      stubMotionPermission(answer)

      await expect(requestMotionAccess()).resolves.toBe('denied')
    },
  )

  it('is granted once the sensor sends data', async () => {
    vi.useFakeTimers()
    const result = requestMotionAccess()
    await vi.advanceTimersByTimeAsync(0)

    emitMotion(STILL)

    await expect(result).resolves.toBe('granted')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('reports a device that never sends data', async () => {
    vi.useFakeTimers()
    const remove = vi.spyOn(window, 'removeEventListener')
    const result = requestMotionAccess()
    await vi.advanceTimersByTimeAsync(0)

    window.dispatchEvent(motionEvent()) // lo que emite un portátil: sin lecturas
    await vi.advanceTimersByTimeAsync(SENSOR_PROBE_MS)

    await expect(result).resolves.toBe('no-data')
    expect(remove).toHaveBeenCalledWith('devicemotion', expect.any(Function))
    remove.mockRestore()
  })
})
