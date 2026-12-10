import type { MotionAccess } from './gameMachine'
import { hasMotionData } from './shake'

/** Tiempo para recibir la primera lectura antes de dar el dispositivo por "sin sensores". */
export const SENSOR_PROBE_MS = 2_500

type PermissionedMotionEvent = typeof DeviceMotionEvent & {
  requestPermission?: () => Promise<PermissionState>
}

/** Un portátil expone la API pero nunca entrega lecturas: hay que comprobarlo. */
const probeSensor = (): Promise<MotionAccess> =>
  new Promise((resolve) => {
    const finish = (access: MotionAccess) => {
      clearTimeout(timeout)
      window.removeEventListener('devicemotion', onMotion)
      resolve(access)
    }
    const onMotion = (event: DeviceMotionEvent) => {
      if (hasMotionData(event)) finish('granted')
    }
    const timeout = setTimeout(() => finish('no-data'), SENSOR_PROBE_MS)
    window.addEventListener('devicemotion', onMotion)
  })

/**
 * Llamar directamente desde el `onClick`: iOS solo muestra el aviso si `requestPermission`
 * se invoca antes del primer `await` del gesto del usuario.
 */
export const requestMotionAccess = async (): Promise<MotionAccess> => {
  const motion = window.DeviceMotionEvent as PermissionedMotionEvent | undefined
  if (!motion) return 'unsupported'

  if (typeof motion.requestPermission === 'function') {
    try {
      if ((await motion.requestPermission()) !== 'granted') return 'denied'
    } catch {
      return 'denied' // NotAllowedError: el navegador no admitió la petición
    }
  }
  return probeSensor()
}
