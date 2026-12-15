import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { useClearRehearsal, useRehearsal, useStartRehearsal } from '@/lib/api/hooks/rehearsal'
import { MAX_REHEARSAL_PLAYS, type RehearsalStatus } from '@/lib/api/schemas/rehearsal'
import { Button } from '@/ui/Button'
import { Card } from '@/ui/Card'
import { TextField } from '@/ui/TextField'
import { adminErrorCopy } from './adminErrors'
import { ConfirmDialog } from './ConfirmDialog'
import { plural } from './format'
import { Loading, LoadError } from './LoadError'

const COUNT_ERROR = `Escribe un entero entre 1 y ${MAX_REHEARSAL_PLAYS}.`

/** Vacío = una jugada por premio (lo decide el servidor); si no, un entero 1..MAX. */
const parseCount = (raw: string): { count?: number; error?: string } => {
  const text = raw.trim()
  if (text === '') return {}
  const count = Number(text)
  const isValid = /^\d+$/.test(text) && count >= 1 && count <= MAX_REHEARSAL_PLAYS
  return isValid ? { count } : { error: COUNT_ERROR }
}

const Figure = ({ label, value }: { label: string; value: number }) => (
  <Card className='flex flex-col p-3!'>
    <dt className='font-condensed text-eyebrow text-gold uppercase'>{label}</dt>
    <dd className='font-condensed text-title-sm font-bold text-pale'>{value}</dd>
  </Card>
)

interface StartDialogProps {
  plays: number
  count: number | undefined
  onClose: () => void
}

const StartDialog = ({ plays, count, onClose }: StartDialogProps) => {
  const start = useStartRehearsal()
  const run = () =>
    start.mutate(count, {
      onSuccess: (done) => {
        onClose()
        toast.success(`Se registraron ${plural(done.created, 'jugada', 'jugadas')} de ensayo.`)
      },
    })

  return (
    <ConfirmDialog
      title='Registrar jugadas de ensayo'
      confirmLabel='Registrar'
      isPending={start.isPending}
      error={start.isError ? adminErrorCopy(start.error) : undefined}
      onConfirm={run}
      onCancel={onClose}
    >
      <p>
        Se simularán {plural(plays, 'jugada', 'jugadas')} terminadas con correos reales de la lista
        permitida que todavía no han jugado.
      </p>
      <p>
        Esos correos figurarán como «ya jugó» hasta que termines el ensayo. Termínalo antes de abrir
        al público.
      </p>
    </ConfirmDialog>
  )
}

const EndDialog = ({ status, onClose }: { status: RehearsalStatus; onClose: () => void }) => {
  const clear = useClearRehearsal()
  const run = () =>
    clear.mutate(undefined, {
      onSuccess: (done) => {
        onClose()
        toast.success(
          `Ensayo terminado: se borraron ${plural(done.deletedParticipants, 'jugada', 'jugadas')} y ${plural(done.deletedDraws, 'sorteo', 'sorteos')}.`,
        )
      },
    })

  return (
    <ConfirmDialog
      title='Terminar el ensayo'
      confirmLabel='Terminar y borrar'
      isDanger
      isPending={clear.isPending}
      error={clear.isError ? adminErrorCopy(clear.error) : undefined}
      onConfirm={run}
      onCancel={onClose}
    >
      <p>
        Se borrarán {plural(status.participants, 'jugada simulada', 'jugadas simuladas')} y{' '}
        {plural(status.draws, 'sorteo de ensayo', 'sorteos de ensayo')}. Los participantes reales y
        sus sorteos no se tocan; esos correos podrán jugar de nuevo.
      </p>
    </ConfirmDialog>
  )
}

type Dialog = { name: 'start'; count: number | undefined } | { name: 'end' } | null

const NextSteps = () => (
  <Card className='flex flex-col gap-1 p-3!'>
    <p className='text-body text-pale'>
      Siguiente: en la pestaña Sorteo pulsa «Realizar sorteo» y mira el resultado en la pantalla
      pública.
    </p>
    <a
      href='/display'
      target='_blank'
      rel='noreferrer'
      className='w-fit text-body text-gold underline'
    >
      Abrir la pantalla pública (/display)
    </a>
  </Card>
)

const Intro = () => (
  <>
    <p className='text-body text-muted'>
      Simula que los invitados jugaron para probar el sorteo y la pantalla final con la lista real.
      Lo simulado se puede borrar sin tocar a los participantes reales.
    </p>
    <Card className='p-3!'>
      <p className='text-body text-pale'>
        Mientras haya jugadas simuladas, sus correos figuran como «ya jugó» y no podrán jugar en el
        móvil. Termina el ensayo antes de abrir al público.
      </p>
    </Card>
  </>
)

const Figures = ({ status }: { status: RehearsalStatus }) => (
  <dl className='grid grid-cols-2 gap-2 md:grid-cols-4'>
    <Figure label='Jugadas simuladas' value={status.participants} />
    <Figure label='Sorteos de ensayo' value={status.draws} />
    <Figure label='Correos disponibles' value={status.available} />
    <Figure label='Premios activos' value={status.prizesActive} />
  </dl>
)

interface RehearsalFormProps {
  status: RehearsalStatus
  onRegister: (count: number | undefined) => void
  onEnd: () => void
}

const RehearsalForm = ({ status, onRegister, onEnd }: RehearsalFormProps) => {
  const [raw, setRaw] = useState('')
  const { count, error } = parseCount(raw)
  const isEmpty = status.participants === 0 && status.draws === 0
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!error && status.available > 0) onRegister(count)
  }

  return (
    <form onSubmit={submit} noValidate className='flex flex-col gap-3 sm:max-w-md'>
      <TextField
        label='Jugadas a simular (vacío: una por premio)'
        inputMode='numeric'
        autoComplete='off'
        placeholder={String(Math.min(status.prizesActive, status.available))}
        value={raw}
        error={error}
        onChange={(event) => setRaw(event.target.value)}
      />
      {status.available === 0 && (
        <p className='text-label text-muted'>No quedan correos de la lista permitida sin jugar.</p>
      )}
      <div className='flex flex-col gap-2 sm:flex-row'>
        <Button type='submit' isBlock={false} disabled={Boolean(error) || status.available === 0}>
          Registrar jugadas de ensayo
        </Button>
        <Button variant='danger' isBlock={false} disabled={isEmpty} onClick={onEnd}>
          Terminar ensayo
        </Button>
      </div>
    </form>
  )
}

/** El servidor recorta a los correos disponibles; el diálogo anuncia lo que de verdad se creará. */
const plannedPlays = (status: RehearsalStatus, count: number | undefined): number =>
  Math.min(count ?? status.prizesActive, status.available)

const RehearsalBody = ({ status }: { status: RehearsalStatus }) => {
  const [dialog, setDialog] = useState<Dialog>(null)
  const close = () => setDialog(null)

  return (
    <>
      <Intro />
      <Figures status={status} />
      <RehearsalForm
        status={status}
        onRegister={(count) => setDialog({ name: 'start', count })}
        onEnd={() => setDialog({ name: 'end' })}
      />
      {status.participants > 0 && (
        <>
          <p className='text-body text-pale'>
            Hay {plural(status.participants, 'jugada simulada', 'jugadas simuladas')}.
          </p>
          <NextSteps />
        </>
      )}
      {dialog?.name === 'start' && (
        <StartDialog
          plays={plannedPlays(status, dialog.count)}
          count={dialog.count}
          onClose={close}
        />
      )}
      {dialog?.name === 'end' && <EndDialog status={status} onClose={close} />}
    </>
  )
}

export const RehearsalPanel = () => {
  const { data, error, isError, refetch } = useRehearsal()

  return (
    <>
      {isError && <LoadError error={error} onRetry={() => void refetch()} />}
      {!data && !isError && <Loading />}
      {data && <RehearsalBody status={data} />}
    </>
  )
}
