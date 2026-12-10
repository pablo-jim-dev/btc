import { useEffect } from 'react'

/**
 * Evita que la pantalla se apague durante la ronda: agitar no cuenta como actividad y el
 * bloqueo automático de iOS (30 s) es más corto que la partida. Es una mejora opcional: si
 * el navegador no la admite o la rechaza, se juega igual.
 */
export const useWakeLock = (isActive: boolean): void => {
  useEffect(() => {
    if (!isActive || !('wakeLock' in navigator)) return
    let isCancelled = false
    let lock: WakeLockSentinel | null = null

    const acquire = () => {
      navigator.wakeLock
        .request('screen')
        .then((sentinel) => {
          if (isCancelled) return sentinel.release()
          void lock?.release()
          lock = sentinel
        })
        .catch(() => {
          // Rechazado (ahorro de batería, pestaña oculta): no hay nada que mostrar.
        })
    }
    // El navegador suelta el bloqueo al ocultar la página (p. ej. al abrir una notificación).
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') acquire()
    }
    acquire()
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      isCancelled = true
      document.removeEventListener('visibilitychange', onVisibilityChange)
      void lock?.release()
    }
  }, [isActive])
}
