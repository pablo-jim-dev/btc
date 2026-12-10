import { useEffect } from 'react'

/** El ritmo más rápido que el juego deja pasar (6 golpes/s). */
export const AUTO_HIT_INTERVAL_MS = 1000 / 6

/** Golpea sola mientras esté activa: para ver la piñata bajo carga y medir rendimiento. */
export const useAutoHits = (isActive: boolean, onHit: () => void): void => {
  useEffect(() => {
    if (!isActive) return
    const timer = window.setInterval(onHit, AUTO_HIT_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [isActive, onHit])
}
