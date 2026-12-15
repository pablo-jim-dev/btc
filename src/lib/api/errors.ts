import { AxiosError, isAxiosError, isCancel } from 'axios'
import { apiErrorBodySchema, validationDetailsSchema } from './schemas/common'

/** Códigos que emite el backend (docs/API.md). */
export type ServerErrorCode =
  | 'VALIDATION_ERROR'
  | 'INVALID_JSON'
  | 'BAD_REQUEST'
  | 'PAYLOAD_TOO_LARGE'
  | 'NOT_FOUND'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR'
  | 'ALREADY_PLAYED'
  | 'TOO_EARLY'
  | 'INVALID_SCORE'
  | 'ATTEMPT_EXPIRED'
  | 'ATTEMPT_NOT_FOUND'
  | 'ATTEMPT_CHANGED'
  | 'NO_DRAW'
  | 'UNAUTHORIZED'
  | 'INVALID_CREDENTIALS'
  | 'ALREADY_IN_ALLOWLIST'
  | 'NOT_IN_ALLOWLIST'
  | 'FILE_REQUIRED'
  | 'INVALID_UPLOAD'
  | 'FILE_TOO_LARGE'
  | 'UNSUPPORTED_FILE_TYPE'
  | 'INVALID_IMPORT_FILE'
  | 'EMPTY_IMPORT'
  | 'DRAW_EXISTS'
  | 'NO_PRIZES'
  | 'NO_ELIGIBLE'
  | 'PUBLIC_DRAW_DISABLED'
  | 'DRAW_CONFLICT'
  | 'INVALID_CONFIRMATION'
  | 'PRIZE_NOT_FOUND'
  | 'RANK_REQUIRED'
  | 'REPLACE_WITH_ERRORS'
  | 'NO_AVAILABLE_EMAILS'

/** Códigos que genera el cliente cuando no hay un error de la API que mostrar. */
export type ClientErrorCode =
  'NETWORK_ERROR' | 'TIMEOUT' | 'HTTP_ERROR' | 'INVALID_RESPONSE' | 'UNKNOWN_ERROR'

export type ApiErrorCode = ServerErrorCode | ClientErrorCode | (string & {})

const CLIENT_MESSAGES: Record<ClientErrorCode | 'RATE_LIMITED', string> = {
  NETWORK_ERROR: 'Sin conexión con el servidor. Revisa tu internet e inténtalo de nuevo.',
  TIMEOUT: 'El servidor tardó demasiado en responder. Inténtalo de nuevo.',
  HTTP_ERROR: 'El servidor no está disponible. Inténtalo de nuevo en un momento.',
  INVALID_RESPONSE: 'El servidor envió una respuesta inesperada.',
  UNKNOWN_ERROR: 'Algo salió mal. Inténtalo de nuevo.',
  RATE_LIMITED: 'Demasiadas peticiones. Espera un momento.',
}

interface ApiErrorOptions {
  status?: number
  details?: unknown
  cause?: unknown
}

export class ApiError extends Error {
  readonly code: ApiErrorCode
  readonly status: number | undefined
  readonly details: unknown

  constructor(code: ApiErrorCode, message: string, options: ApiErrorOptions = {}) {
    super(message, { cause: options.cause })
    this.name = 'ApiError'
    this.code = code
    this.status = options.status
    this.details = options.details
  }
}

export const clientError = (
  code: keyof typeof CLIENT_MESSAGES,
  options?: ApiErrorOptions,
): ApiError => new ApiError(code, CLIENT_MESSAGES[code], options)

export const isApiError = (error: unknown, code?: ApiErrorCode): error is ApiError =>
  error instanceof ApiError && (code === undefined || error.code === code)

/** En las descargas (`responseType: 'blob'`) el JSON de error también llega como Blob. */
const readBody = async (data: unknown): Promise<unknown> => {
  if (!(data instanceof Blob)) return data
  try {
    return JSON.parse(await data.text()) as unknown
  } catch {
    return undefined // no era JSON: se trata como respuesta sin cuerpo de la API
  }
}

const fromAxiosError = async (error: AxiosError): Promise<ApiError> => {
  const { response } = error
  if (!response) {
    const isTimeout = error.code === AxiosError.ECONNABORTED || error.code === AxiosError.ETIMEDOUT
    return clientError(isTimeout ? 'TIMEOUT' : 'NETWORK_ERROR', { cause: error })
  }

  const { status } = response
  const parsed = apiErrorBodySchema.safeParse(await readBody(response.data))
  if (!parsed.success) {
    return clientError(status === 429 ? 'RATE_LIMITED' : 'HTTP_ERROR', { status, cause: error })
  }
  const { code, message, details } = parsed.data.error
  return new ApiError(code, message, { status, details, cause: error })
}

/** Convierte cualquier fallo en `ApiError`. Las cancelaciones se relanzan tal cual. */
export const toApiError = async (error: unknown): Promise<ApiError> => {
  if (isCancel(error)) throw error
  if (isApiError(error)) return error
  if (isAxiosError(error)) return fromAxiosError(error)
  return clientError('UNKNOWN_ERROR', { cause: error })
}

/** `VALIDATION_ERROR` → `{ email: 'mensaje' }` para pintar errores junto a cada campo. */
export const fieldErrors = (error: ApiError): Readonly<Record<string, string>> => {
  const parsed = validationDetailsSchema.safeParse(error.details)
  if (!parsed.success) return {}
  return parsed.data.reduce<Record<string, string>>((fields, { field, message }) => {
    const name = field.replace(/^(body|query|params)\./, '')
    return name in fields ? fields : { ...fields, [name]: message }
  }, {})
}

/** Solo merece reintentar lo transitorio: red, timeout y 5xx. */
export const isRetryableError = (error: unknown): boolean => {
  if (!isApiError(error)) return false
  if (error.code === 'NETWORK_ERROR' || error.code === 'TIMEOUT') return true
  return error.status !== undefined && error.status >= 500
}
