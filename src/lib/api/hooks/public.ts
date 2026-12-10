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

export const useLatestDraw = ({ enabled = true }: { enabled?: boolean } = {}) =>
  useQuery({
    queryKey: queryKeys.latestDraw,
    queryFn: ({ signal }) => getLatestDraw(signal),
    enabled,
  })

export const usePublicStats = () =>
  useQuery({
    queryKey: queryKeys.publicStats,
    queryFn: ({ signal }) => getPublicStats(signal),
    refetchInterval: PUBLIC_STATS_POLL_MS,
  })
