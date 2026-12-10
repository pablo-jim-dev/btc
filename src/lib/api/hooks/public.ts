import { useMutation, useQuery } from '@tanstack/react-query'
import { finishAttempt, getLatestDraw, getPublicStats, startAttempt } from '../endpoints/public'
import { isApiError, isRetryableError } from '../errors'
import { MAX_RETRIES } from '../queryClient'
import { queryKeys } from './queryKeys'

/** La pantalla principal refresca el contador cada 5 s. */
export const PUBLIC_STATS_POLL_MS = 5_000

/** Sin reintentos: cada `start` reinicia el reloj del servidor. */
export const useStartAttempt = () => useMutation({ mutationFn: startAttempt })

/** `finish` es idempotente: se reintenta ante fallos transitorios y `ATTEMPT_CHANGED`. */
export const useFinishAttempt = () =>
  useMutation({
    mutationFn: finishAttempt,
    retry: (failures, error) =>
      failures < MAX_RETRIES && (isRetryableError(error) || isApiError(error, 'ATTEMPT_CHANGED')),
  })

/**
 * Mutación y no query: se pide al pulsar "Conocer resultados" y la pantalla se queda con esa foto
 * (un re-sorteo no cambia los nombres a mitad del revelado). Sin red falla, no se pausa.
 */
export const useFetchLatestDraw = () =>
  useMutation({
    mutationFn: () => getLatestDraw(),
    retry: (failures, error) => failures < MAX_RETRIES && isRetryableError(error),
  })

export const usePublicStats = () =>
  useQuery({
    queryKey: queryKeys.publicStats,
    queryFn: ({ signal }) => getPublicStats(signal),
    refetchInterval: PUBLIC_STATS_POLL_MS,
    // Sin red debe fallar (y avisar en pantalla), no pausar el contador en silencio.
    networkMode: 'always',
  })
