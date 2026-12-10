import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { useAddAllowed } from '@/lib/api/hooks/admin'
import { Button } from '@/ui/Button'
import { Card } from '@/ui/Card'
import { ErrorText } from '@/ui/ErrorText'
import { TextField } from '@/ui/TextField'
import { adminErrorCopy } from './adminErrors'

const EMPTY = { email: '', name: '' }
const ADD_COPY = { VALIDATION_ERROR: 'El correo no es válido.' }

export const AddAllowedForm = () => {
  const [form, setForm] = useState(EMPTY)
  const add = useAddAllowed()
  const email = form.email.trim()
  const name = form.name.trim()

  const submit = (event: FormEvent) => {
    event.preventDefault()
    add.mutate(name ? { email, name } : { email }, {
      onSuccess: (added) => {
        setForm(EMPTY)
        toast.success(`${added.email} añadido a la lista`)
      },
    })
  }

  return (
    <Card className='p-3!'>
      <form
        onSubmit={submit}
        noValidate
        className='grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end'
      >
        <TextField
          label='Correo'
          type='email'
          autoComplete='off'
          value={form.email}
          onChange={(event) => setForm({ ...form, email: event.target.value })}
        />
        <TextField
          label='Nombre (opcional)'
          autoComplete='off'
          maxLength={120}
          value={form.name}
          onChange={(event) => setForm({ ...form, name: event.target.value })}
        />
        <Button
          type='submit'
          variant='secondary'
          disabled={!email || add.isPending}
          className='min-h-11'
        >
          Añadir
        </Button>
      </form>
      {add.isError && <ErrorText className='mt-2'>{adminErrorCopy(add.error, ADD_COPY)}</ErrorText>}
    </Card>
  )
}
