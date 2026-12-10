import { useState } from 'react'
import { toast } from 'sonner'
import { useAdminStats, useResetEvent } from '@/lib/api/hooks/admin'
import { Button } from '@/ui/Button'
import { Card } from '@/ui/Card'
import { TextField } from '@/ui/TextField'
import { adminErrorCopy } from './adminErrors'
import { ConfirmDialog } from './ConfirmDialog'
import { plural } from './format'

const ResetDialog = ({ eventSlug, onClose }: { eventSlug: string; onClose: () => void }) => {
  const [typed, setTyped] = useState('')
  const reset = useResetEvent()
  const phrase = `BORRAR ${eventSlug}`

  const run = () =>
    reset.mutate(typed, {
      onSuccess: ({ deletedParticipants, deletedDraws }) => {
        onClose()
        toast.success(
          `Evento reiniciado: se borraron ${plural(deletedParticipants, 'participante', 'participantes')} y ${plural(deletedDraws, 'sorteo', 'sorteos')}.`,
        )
      },
    })

  return (
    <ConfirmDialog
      title='Reiniciar el evento'
      confirmLabel='Borrar definitivamente'
      isDanger
      isPending={reset.isPending}
      isConfirmDisabled={typed !== phrase}
      error={reset.isError ? adminErrorCopy(reset.error) : undefined}
      onConfirm={run}
      onCancel={onClose}
    >
      <p>No se puede deshacer. Exporta antes los ganadores si los necesitas.</p>
      <TextField
        label={`Escribe ${phrase} para confirmar`}
        autoComplete='off'
        autoCapitalize='off'
        spellCheck={false}
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
      />
    </ConfirmDialog>
  )
}

export const EventPanel = () => {
  const { data: stats } = useAdminStats()
  const [isResetting, setIsResetting] = useState(false)

  return (
    <Card className='flex flex-col items-start gap-3'>
      <p className='text-body'>
        Borra <strong>participantes y sorteos</strong> del evento
        {stats ? ` ${stats.eventSlug}` : ''}. Se conservan la lista permitida y los premios.
      </p>
      <Button
        variant='danger'
        isBlock={false}
        disabled={!stats}
        onClick={() => setIsResetting(true)}
      >
        Borrar participantes y sorteos
      </Button>
      {isResetting && stats && (
        <ResetDialog eventSlug={stats.eventSlug} onClose={() => setIsResetting(false)} />
      )}
    </Card>
  )
}
