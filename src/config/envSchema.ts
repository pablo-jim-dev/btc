import { z } from 'zod'

/**
 * Validación de las variables VITE_* (puro: lo usan la app y `vite.config.ts` al compilar).
 * Todo lo que empiece por VITE_ puede acabar en el bundle público: nada de secretos.
 */
const SECRET_NAME = /^VITE_.*(PASSWORD|SECRET|TOKEN|KEY|CREDENTIAL)/i
const API_PATH = '/api/v1'

const httpUrl = z
  .url({ protocol: /^https?$/, error: 'debe ser una URL http(s)' })
  .transform((url) => url.replace(/\/+$/, ''))

const envSchema = z.object({
  VITE_API_URL: httpUrl.refine((url) => url.endsWith(API_PATH), `debe terminar en ${API_PATH}`),
  VITE_PUBLIC_URL: httpUrl,
})

export interface PublicEnv {
  readonly apiUrl: string
  readonly publicUrl: string
}

export class EnvError extends Error {
  constructor(issues: readonly string[]) {
    super(`Variables de entorno inválidas:\n  - ${issues.join('\n  - ')}`)
    this.name = 'EnvError'
  }
}

/** Los mensajes nombran la variable pero nunca incluyen su valor. */
export const parsePublicEnv = (source: Readonly<Record<string, unknown>>): PublicEnv => {
  const secrets = Object.keys(source).filter((name) => SECRET_NAME.test(name))
  if (secrets.length > 0) {
    throw new EnvError(secrets.map((name) => `${name}: un secreto no puede llevar prefijo VITE_`))
  }

  const result = envSchema.safeParse(source)
  if (!result.success) {
    throw new EnvError(result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`))
  }
  return Object.freeze({
    apiUrl: result.data.VITE_API_URL,
    publicUrl: result.data.VITE_PUBLIC_URL,
  })
}
