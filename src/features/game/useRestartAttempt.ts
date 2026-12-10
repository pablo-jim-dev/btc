import { useNavigate } from 'react-router'
import { attemptStore } from './attemptStore'

/** El intento ya no sirve: al registro, con los datos puestos, para volver a `start`. */
export const useRestartAttempt = () => {
  const navigate = useNavigate()

  return () => {
    attemptStore.clearAttempt()
    void navigate('/', { replace: true, state: { notice: 'expired' } })
  }
}
