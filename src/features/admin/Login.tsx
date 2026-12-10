import { useState, type FormEvent } from 'react'
import { useAdminLogin } from '@/lib/api/hooks/admin'
import { Button } from '@/ui/Button'
import { Card } from '@/ui/Card'
import { ErrorText } from '@/ui/ErrorText'
import { TextField } from '@/ui/TextField'
import { adminErrorCopy } from './adminErrors'

const LOGIN_COPY = { RATE_LIMITED: 'Demasiados intentos. Espera 15 minutos.' }

export const Login = ({ isExpired }: { isExpired: boolean }) => {
  const [password, setPassword] = useState('')
  const login = useAdminLogin()

  const submit = (event: FormEvent) => {
    event.preventDefault()
    login.mutate(password)
  }

  return (
    <Card className='mx-auto w-full max-w-sm'>
      <form onSubmit={submit} className='flex flex-col gap-4'>
        {isExpired && (
          <p role='status' className='text-body text-gold'>
            Tu sesión expiró. Vuelve a entrar.
          </p>
        )}
        <TextField
          label='Contraseña'
          type='password'
          autoComplete='current-password'
          autoFocus
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {login.isError && <ErrorText>{adminErrorCopy(login.error, LOGIN_COPY)}</ErrorText>}
        <Button type='submit' disabled={password === '' || login.isPending}>
          Entrar
        </Button>
      </form>
    </Card>
  )
}
