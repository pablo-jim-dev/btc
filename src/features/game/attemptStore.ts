/**
 * Intento en curso y datos del participante, solo en la pestaña (`sessionStorage`), para
 * reanudar tras una recarga. Lo leído se valida: el almacenamiento no es de fiar.
 */
import { z } from 'zod'
import { gameRulesSchema } from '@/lib/api/schemas/participants'
import { safeStorage } from '@/lib/safeStorage'
import { registrationSchema, type Registrant } from '@/features/registration/registrationSchema'

const ATTEMPT_KEY = 'btc.attempt'
const REGISTRANT_KEY = 'btc.registrant'

const attemptSchema = z.object({
  attemptToken: z.string().min(1),
  rules: gameRulesSchema,
  /** Puntuación pendiente de enviar; `null` mientras no se haya jugado. */
  score: z.int().positive().nullable(),
})

export type StoredAttempt = z.infer<typeof attemptSchema>

const write = (key: string, value: unknown): void => safeStorage.set(key, JSON.stringify(value))

const remove = (key: string): void => safeStorage.remove(key)

const read = <S extends z.ZodType>(key: string, schema: S): z.output<S> | null => {
  const raw = safeStorage.get(key)
  if (raw === null) return null
  try {
    return schema.parse(JSON.parse(raw))
  } catch {
    remove(key) // corrupto o de una versión anterior: empezar de cero
    return null
  }
}

export const attemptStore = {
  loadAttempt: (): StoredAttempt | null => read(ATTEMPT_KEY, attemptSchema),
  saveAttempt: (attempt: StoredAttempt): void => write(ATTEMPT_KEY, attempt),
  clearAttempt: (): void => remove(ATTEMPT_KEY),
  /** `false` si el navegador bloquea el almacenamiento y el intento solo vive en memoria. */
  survivesReload: (): boolean => safeStorage.isPersisted(ATTEMPT_KEY),
  loadRegistrant: (): Registrant | null => read(REGISTRANT_KEY, registrationSchema),
  saveRegistrant: (registrant: Registrant): void => write(REGISTRANT_KEY, registrant),
  clearAll: (): void => {
    remove(ATTEMPT_KEY)
    remove(REGISTRANT_KEY)
  },
} as const
