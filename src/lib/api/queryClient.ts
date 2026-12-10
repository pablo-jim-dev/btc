import { QueryClient } from '@tanstack/react-query'
import { isRetryableError } from './errors'

export const MAX_RETRIES = 2
const STALE_TIME_MS = 5_000

interface QueryClientOptions {
  /** Solo para tests; por defecto, backoff exponencial de React Query. */
  retryDelay?: number
}

export const createQueryClient = ({ retryDelay }: QueryClientOptions = {}): QueryClient =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failures, error) => failures < MAX_RETRIES && isRetryableError(error),
        staleTime: STALE_TIME_MS,
        refetchOnWindowFocus: false,
        ...(retryDelay === undefined ? {} : { retryDelay }),
      },
      mutations: {
        retry: false,
        // Sin red debe fallar con NETWORK_ERROR (y poder reintentarse), no quedarse en pausa.
        networkMode: 'always',
        ...(retryDelay === undefined ? {} : { retryDelay }),
      },
    },
  })
