import { z } from 'zod'

export const MISSING_FIELDS = 'Completa los tres campos para continuar.'

const MAX_NAME_LENGTH = 60
const MAX_EMAIL_LENGTH = 254
/** El mismo criterio que el servidor (`lib/email.ts`): no rechazar lo que él acepta. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/
const INVALID_EMAIL = 'Escribe un correo válido, como nombre@correo.com'

const personName = z
  .string()
  .trim()
  .min(1)
  .max(MAX_NAME_LENGTH, `Máximo ${MAX_NAME_LENGTH} caracteres`)

export const registrationSchema = z.object({
  name: personName,
  lastname: personName,
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(MAX_EMAIL_LENGTH, INVALID_EMAIL)
    .regex(EMAIL_PATTERN, INVALID_EMAIL),
})

export type Registrant = z.infer<typeof registrationSchema>
export type RegistrationField = keyof Registrant
export type FieldMessages = Partial<Readonly<Record<string, string>>>

export const REGISTRATION_FIELDS: readonly RegistrationField[] = ['name', 'lastname', 'email']

export interface RegistrationErrors {
  /** Mensaje del formulario entero (campos vacíos). */
  readonly form: string | null
  readonly fields: FieldMessages
  readonly missing: readonly RegistrationField[]
}

type Validation =
  { data: Registrant; errors?: undefined } | { data?: undefined; errors: RegistrationErrors }

export const validateRegistration = (values: Registrant): Validation => {
  const parsed = registrationSchema.safeParse(values)
  if (parsed.success) return { data: parsed.data }

  const missing = REGISTRATION_FIELDS.filter((field) => values[field].trim() === '')
  const fields = parsed.error.issues.reduce<FieldMessages>((messages, issue) => {
    const field = issue.path[0] as RegistrationField
    if (missing.includes(field) || messages[field]) return messages
    return { ...messages, [field]: issue.message }
  }, {})

  return { errors: { form: missing.length > 0 ? MISSING_FIELDS : null, fields, missing } }
}
