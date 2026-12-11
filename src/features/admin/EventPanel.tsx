import { useState } from 'react'
import { toast } from 'sonner'
import { useAdminStats, useExportParticipants, useRestartEvent } from '@/lib/api/hooks/admin'
import { Button } from '@/ui/Button'
import { Card } from '@/ui/Card'
import { TextField } from '@/ui/TextField'
import { adminErrorCopy } from './adminErrors'
import { ConfirmDialog } from './ConfirmDialog'
import { plural } from './format'

const RestartDialog = ({ eventSlug, onClose }: { eventSlug: string; onClose: () => void }) => {
  const [typed, setTyped] = useState('')
  const restart = useRestartEvent()
  const phrase = `REINICIAR ${eventSlug}`

  const run = () =>
    restart.mutate(typed, {
      onSuccess: (archived) => {
        onClose()
        toast.success(
          `Evento reiniciado: la ejecución ${archived.number} quedó archivada con ${plural(archived.registered, 'participante', 'participantes')}.`,
        )
      },
    })

  return (
    <ConfirmDialog
      title='Reiniciar el evento'
      confirmLabel='Reiniciar y archivar'
      isPending={restart.isPending}
      isConfirmDisabled={typed !== phrase}
      error={restart.isError ? adminErrorCopy(restart.error) : undefined}
      onConfirm={run}
      onCancel={onClose}
    >
      <p>
        El evento queda vacío para empezar de nuevo, con la misma lista permitida. No se borra nada:
        lo jugado hasta ahora se guarda como una ejecución que puedes consultar, descargar, archivar
        o eliminar en la pestaña Ejecuciones.
      </p>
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

const BackupButton = () => {
  const backup = useExportParticipants()
  const download = () =>
    backup.mutateAsync().catch((error: unknown) => toast.error(adminErrorCopy(error)))

  return (
    <Button variant='secondary' isBlock={false} disabled={backup.isPending} onClick={download}>
      Exportar participantes (XLSX)
    </Button>
  )
}

export const EventPanel = () => {
  const { data: stats } = useAdminStats()
  const [isRestarting, setIsRestarting] = useState(false)

  return (
    <Card className='flex flex-col items-start gap-3'>
      <p className='text-body'>
        Copia de seguridad: todos los participantes (con puntuación y si son elegibles) y la lista
        permitida.
      </p>
      <BackupButton />
      <p className='text-body'>
        Reiniciar
        {stats ? ` el evento ${stats.eventSlug}` : ' el evento'} guarda lo jugado como una ejecución
        y lo deja vacío para volver a jugar. Se conservan la lista permitida y los premios.
      </p>
      <Button
        variant='secondary'
        isBlock={false}
        disabled={!stats}
        onClick={() => setIsRestarting(true)}
      >
        Reiniciar evento
      </Button>
      {isRestarting && stats && (
        <RestartDialog eventSlug={stats.eventSlug} onClose={() => setIsRestarting(false)} />
      )}
    </Card>
  )
}
