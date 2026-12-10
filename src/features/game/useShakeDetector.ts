import { useCallback, useEffect, useRef, useState } from 'react'
import { INITIAL_SHAKE, registerMotion } from './shake'

/** ~18 fps: el sensor entrega ~60 lecturas por segundo y la pantalla no necesita tantas. */
export const PUBLISH_INTERVAL_MS = 55

interface Options {
  isActive: boolean
  /** Cota del servidor (`rules.scoreMax`). */
  maxHits: number
}

/**
 * Cuenta golpes mientras `isActive`. Las lecturas se acumulan en un ref y la UI se actualiza
 * por `requestAnimationFrame`; `readHits` da el total exacto al acabar la ronda.
 */
export const useShakeDetector = ({ isActive, maxHits }: Options) => {
  const shakeRef = useRef(INITIAL_SHAKE)
  const [hits, setHits] = useState(0)

  const readHits = useCallback(() => Math.min(shakeRef.current.hits, maxHits), [maxHits])

  useEffect(() => {
    if (!isActive) return
    shakeRef.current = INITIAL_SHAKE

    const onMotion = (event: DeviceMotionEvent) => {
      shakeRef.current = registerMotion(shakeRef.current, event, performance.now())
    }
    let publishedAt = Number.NEGATIVE_INFINITY
    const publish = (time: number) => {
      if (time - publishedAt >= PUBLISH_INTERVAL_MS) {
        publishedAt = time
        setHits(readHits())
      }
      frame = requestAnimationFrame(publish)
    }
    let frame = requestAnimationFrame(publish)
    window.addEventListener('devicemotion', onMotion)

    return () => {
      window.removeEventListener('devicemotion', onMotion)
      cancelAnimationFrame(frame)
    }
  }, [isActive, readHits])

  return { hits, readHits }
}
