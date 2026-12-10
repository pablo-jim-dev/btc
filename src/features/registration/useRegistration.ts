import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { attemptStore } from '@/features/game/attemptStore'
import { fieldErrors, isApiError } from '@/lib/api/errors'
import { useStartAttempt } from '@/lib/api/hooks/public'
import { enterGame } from './enterGame'
import {
  validateRegistration,
  type Registrant,
  type RegistrationErrors,
  type RegistrationField,
} from './registrationSchema'

const EMPTY: Registrant = { name: '', lastname: '', email: '' }

/** Errores del último envío al servidor, repartidos entre el formulario y sus campos. */
const serverErrors = (error: unknown): RegistrationErrors | null => {
  if (!isApiError(error) || error.code === 'ALREADY_PLAYED') return null
  const fields = fieldErrors(error)
  const form = Object.keys(fields).length > 0 ? null : error.message
  return { form, fields, missing: [] }
}

export const useRegistration = () => {
  const navigate = useNavigate()
  const start = useStartAttempt()
  const [values, setValues] = useState(() => attemptStore.loadRegistrant() ?? EMPTY)
  const [localErrors, setLocalErrors] = useState<RegistrationErrors | null>(null)

  const change = (field: RegistrationField, value: string) =>
    setValues((current) => ({ ...current, [field]: value }))

  const send = (registrant: Registrant) =>
    start.mutate(registrant, {
      onSuccess: ({ attemptToken, rules }) => {
        attemptStore.saveRegistrant(registrant)
        attemptStore.saveAttempt({ attemptToken, rules, score: null, startedAt: Date.now() })
        enterGame(navigate)
      },
      onError: (error) => {
        if (!isApiError(error, 'ALREADY_PLAYED')) return
        void navigate('/done', { state: { alreadyPlayed: true } })
      },
    })

  // Tras el éxito sigue "enviando" mientras carga el juego: otro `start` anularía el token.
  const isSending = start.isPending || start.isSuccess

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (isSending) return
    const { data, errors } = validateRegistration(values)
    setLocalErrors(errors ?? null)
    if (data) send(data)
    else start.reset()
  }

  return {
    values,
    change,
    submit,
    errors: localErrors ?? serverErrors(start.error),
    isSending,
    canRetry: start.isError && !localErrors,
  }
}
