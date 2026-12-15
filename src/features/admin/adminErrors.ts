import { isApiError, type ApiErrorCode } from '@/lib/api/errors'

const GENERIC_COPY = 'Algo salió mal. Inténtalo de nuevo.'

/** Códigos que genera el cliente: su mensaje ya está decidido por código en `lib/api/errors`. */
const CLIENT_CODES: ReadonlySet<ApiErrorCode> = new Set([
  'NETWORK_ERROR',
  'TIMEOUT',
  'HTTP_ERROR',
  'INVALID_RESPONSE',
])

const COPY: Readonly<Record<string, string>> = {
  VALIDATION_ERROR: 'Revisa los datos e inténtalo de nuevo.',
  UNAUTHORIZED: 'Tu sesión expiró. Vuelve a entrar.',
  INVALID_CREDENTIALS: 'Contraseña incorrecta.',
  RATE_LIMITED: 'Demasiadas peticiones. Espera un momento.',
  INTERNAL_ERROR: 'Hubo un error en el servidor. Inténtalo de nuevo.',
  ALREADY_IN_ALLOWLIST: 'Ese correo ya está en la lista.',
  NOT_IN_ALLOWLIST: 'Ese correo ya no está en la lista.',
  FILE_REQUIRED: 'Elige un archivo.',
  INVALID_UPLOAD: 'No se pudo subir el archivo. Elígelo de nuevo.',
  FILE_TOO_LARGE: 'El archivo supera los 2 MB.',
  UNSUPPORTED_FILE_TYPE: 'Solo se aceptan archivos .csv o .xlsx.',
  INVALID_IMPORT_FILE:
    'No se pudo leer el archivo. Revisa que tenga una columna de correos, no esté vacío y no pase de 10 000 filas.',
  EMPTY_IMPORT: 'El archivo no tiene correos válidos: la lista no se reemplaza.',
  PRIZE_NOT_FOUND: 'Ese premio ya no está en la lista.',
  REPLACE_WITH_ERRORS: 'Corrige las filas con errores antes de reemplazar la lista.',
  RANK_REQUIRED: 'Sin columna «rank» solo se puede reemplazar la lista completa.',
  NO_AVAILABLE_EMAILS: 'No quedan correos de la lista permitida sin jugar para simular.',
  NO_DRAW: 'El sorteo aún no se realiza.',
  NO_PRIZES: 'No hay premios activos.',
  NO_ELIGIBLE: 'Nadie es elegible todavía: tienen que jugar y estar en la lista.',
  DRAW_CONFLICT: 'Se lanzó otro sorteo al mismo tiempo. Revisa el resultado antes de repetir.',
  INVALID_CONFIRMATION: 'La frase no coincide. Escríbela exactamente como se muestra.',
  EVENT_EMPTY: 'No hay nada que reiniciar: nadie ha jugado todavía.',
  RESTART_CONFLICT: 'Otro reinicio está en curso. Espera un momento y revisa las ejecuciones.',
  RUN_NOT_FOUND: 'Esa ejecución ya no existe.',
  RUN_IN_PROGRESS: 'Esa ejecución se está archivando. Inténtalo de nuevo en un momento.',
}

/** El texto se decide por `error.code`; `overrides` lo ajusta al contexto de una pantalla. */
export const adminErrorCopy = (
  error: unknown,
  overrides: Readonly<Record<string, string>> = {},
): string => {
  if (!isApiError(error)) return GENERIC_COPY
  if (CLIENT_CODES.has(error.code)) return error.message
  return overrides[error.code] ?? COPY[error.code] ?? GENERIC_COPY
}
