import { useId, useState } from 'react'
import { Navigate, useLocation } from 'react-router'
import { attemptStore } from '@/features/game/attemptStore'
import { Button } from '@/ui/Button'
import { ErrorText } from '@/ui/ErrorText'
import { ScreenShell } from '@/ui/ScreenShell'
import { TextField } from '@/ui/TextField'
import { Title } from '@/ui/Title'
import { REGISTRATION_FIELDS, type RegistrationField } from './registrationSchema'
import { useRegistration } from './useRegistration'

const FIELDS: Readonly<
  Record<RegistrationField, React.ComponentProps<'input'> & { label: string }>
> = {
  name: {
    label: 'Nombre(s)',
    placeholder: 'Escribe tu nombre',
    autoComplete: 'given-name',
    autoCapitalize: 'words',
  },
  lastname: {
    label: 'Apellidos',
    placeholder: 'Escribe tus apellidos',
    autoComplete: 'family-name',
    autoCapitalize: 'words',
  },
  email: {
    label: 'Correo electrónico',
    placeholder: 'nombre@correo.com',
    type: 'email',
    autoComplete: 'email',
    autoCapitalize: 'none',
  },
}

const RegistrationForm = () => {
  const { values, change, submit, errors, isSending, canRetry } = useRegistration()
  const formErrorId = useId()
  const idleLabel = canRetry ? 'Reintentar' : 'Comenzar'

  return (
    <form noValidate onSubmit={submit} className='mt-8 flex flex-col'>
      <div className='flex flex-col gap-2.5'>
        {REGISTRATION_FIELDS.map((field) => (
          <TextField
            key={field}
            {...FIELDS[field]}
            name={field}
            value={values[field]}
            onChange={(event) => change(field, event.target.value)}
            error={errors?.fields[field]}
            aria-invalid={errors?.missing.includes(field) || undefined}
            aria-describedby={errors?.missing.includes(field) ? formErrorId : undefined}
          />
        ))}
      </div>
      <div className='min-h-12.5 pt-1.25 pb-2'>
        {errors?.form && <ErrorText id={formErrorId}>{errors.form}</ErrorText>}
      </div>
      <Button type='submit' disabled={isSending}>
        {isSending ? 'Enviando…' : idleLabel}
      </Button>
    </form>
  )
}

const hasExpired = (state: unknown): boolean =>
  typeof state === 'object' && state !== null && 'notice' in state && state.notice === 'expired'

export const RegisterScreen = () => {
  const { state } = useLocation()
  // Se lee al montar: al enviar, el intento nuevo no debe redirigir antes de `enterGame`.
  const [isResuming] = useState(() => attemptStore.loadAttempt() !== null)
  if (isResuming) return <Navigate to='/play' replace />

  return (
    <ScreenShell eyebrow='Registro' hasLargeLogo>
      <Title className='mt-2.5'>Bienvenido</Title>
      <p className='mt-4.75 px-4 text-center text-body text-muted'>
        Registra tus datos para participar en la piñata digital de BTC.
      </p>
      {hasExpired(state) && (
        <p role='status' className='mt-3 text-center text-label text-gold'>
          Tu intento caducó. Confirma tus datos para volver a empezar.
        </p>
      )}
      <RegistrationForm />
    </ScreenShell>
  )
}
