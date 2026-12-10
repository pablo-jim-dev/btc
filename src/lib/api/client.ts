import axios, { isAxiosError, type AxiosInstance, type AxiosRequestConfig } from 'axios'
import type { z } from 'zod'
import { clientError, toApiError } from './errors'

/** Mayor que el arranque en frío de Render (~50 s): abortar antes perdería respuestas válidas. */
export const REQUEST_TIMEOUT_MS = 75_000
const BEARER = 'Bearer '

interface HttpClientOptions {
  baseURL: string
  getToken?: () => string | null
  /** Se llama con el token que el servidor rechazó (401). */
  onUnauthorized?: (token: string) => void
}

const sentToken = (error: unknown): string | undefined => {
  if (!isAxiosError(error)) return undefined
  const header = error.config?.headers.Authorization
  if (typeof header !== 'string' || !header.startsWith(BEARER)) return undefined
  return header.slice(BEARER.length)
}

export const createHttpClient = ({
  baseURL,
  getToken,
  onUnauthorized,
}: HttpClientOptions): AxiosInstance => {
  const client = axios.create({ baseURL, timeout: REQUEST_TIMEOUT_MS })

  client.interceptors.request.use((config) => {
    const token = getToken?.()
    if (token) config.headers.set('Authorization', `${BEARER}${token}`)
    return config
  })

  client.interceptors.response.use(undefined, async (error: unknown) => {
    const apiError = await toApiError(error)
    const token = sentToken(error)
    if (apiError.status === 401 && token) onUnauthorized?.(token)
    throw apiError
  })

  return client
}

/** Petición cuya respuesta se valida contra el contrato antes de entregarla. */
export const request = async <S extends z.ZodType>(
  client: AxiosInstance,
  schema: S,
  config: AxiosRequestConfig,
): Promise<z.output<S>> => {
  const { data, status } = await client.request<unknown>(config)
  const parsed = schema.safeParse(data)
  if (!parsed.success) {
    throw clientError('INVALID_RESPONSE', { status, cause: parsed.error })
  }
  return parsed.data
}
