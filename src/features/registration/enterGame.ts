import type { NavigateFunction } from 'react-router'
import { attemptStore } from '@/features/game/attemptStore'

const PLAY_PATH = '/play'

/**
 * iPhone, iPad o iPod (un iPad moderno se presenta como Mac táctil). No sirve mirar
 * `DeviceMotionEvent.requestPermission`: Chrome también lo tiene.
 */
const isAppleTouchDevice = (): boolean =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)

/**
 * iOS ofrece «Deshacer escritura» al agitar si la página tiene texto tecleado, y solo una
 * carga nueva vacía ese historial. El intento se reanuda desde `sessionStorage`.
 */
export const enterGame = (navigate: NavigateFunction): void => {
  if (isAppleTouchDevice() && attemptStore.survivesReload()) {
    window.location.assign(PLAY_PATH)
    return
  }
  void navigate(PLAY_PATH)
}
