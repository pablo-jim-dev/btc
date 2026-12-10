import { useNavigate } from 'react-router'
import { isApiError } from '@/lib/api/errors'
import { useFinishAttempt } from '@/lib/api/hooks/public'
import { attemptStore } from './attemptStore'

/** Con estos códigos el intento ya no existe en el servidor: hay que volver a `start`. */
const isDeadAttempt = (error: unknown): boolean =>
  isApiError(error, 'ATTEMPT_EXPIRED') || isApiError(error, 'ATTEMPT_NOT_FOUND')

interface Options {
  attemptToken: string
  onSubmitted: () => void
}

/** Envía la puntuación. Si falla por red, token y puntuación siguen guardados. */
export const useSubmitScore = ({ attemptToken, onSubmitted }: Options) => {
  const navigate = useNavigate()
  const finish = useFinishAttempt()

  const submit = (score: number) =>
    finish.mutate(
      { attemptToken, score },
      {
        onSuccess: () => {
          attemptStore.clearAll()
          onSubmitted()
          void navigate('/done', { replace: true })
        },
        onError: (error) => {
          if (!isDeadAttempt(error)) return
          attemptStore.clearAttempt()
          void navigate('/', { replace: true, state: { notice: 'expired' } })
        },
      },
    )

  return {
    submit,
    isSending: finish.isPending || finish.isSuccess,
    errorMessage: finish.error?.message ?? null,
  }
}
