import { useState } from 'react'
import { toast } from 'sonner'
import { useDeleteRun } from '@/lib/api/hooks/admin'
import type { Run } from '@/lib/api/schemas/admin'
import { TextField } from '@/ui/TextField'
import { adminErrorCopy } from './adminErrors'
import { ConfirmDialog } from './ConfirmDialog'
import { plural } from './format'

/** Eliminar una ejecución es lo único del panel que pierde datos de verdad: frase obligatoria. */
export const DeleteRunDialog = ({ run, onClose }: { run: Run; onClose: () => void }) => {
  const [typed, setTyped] = useState('')
  const remove = useDeleteRun()

  const confirm = () =>
    remove.mutate(
      { id: run.id, confirm: typed },
      {
        onSuccess: ({ number, deletedParticipants, deletedDraws }) => {
          onClose()
          toast.success(
            `Ejecución ${number} eliminada: ${plural(deletedParticipants, 'participante', 'participantes')} y ${plural(deletedDraws, 'sorteo', 'sorteos')}.`,
          )
        },
      },
    )

  return (
    <ConfirmDialog
      title={`Eliminar la ejecución ${run.number}`}
      confirmLabel='Eliminar para siempre'
      isDanger
      isPending={remove.isPending}
      isConfirmDisabled={typed !== run.deletePhrase}
      error={remove.isError ? adminErrorCopy(remove.error) : undefined}
      onConfirm={confirm}
      onCancel={onClose}
    >
      <p>
        Se eliminan sus {plural(run.registered, 'participante', 'participantes')}, su sorteo y su
        copia de la lista permitida. No se puede deshacer. Descarga antes los participantes y los
        ganadores desde la lista.
      </p>
      <TextField
        label={`Escribe ${run.deletePhrase} para confirmar`}
        autoComplete='off'
        autoCapitalize='off'
        spellCheck={false}
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
      />
    </ConfirmDialog>
  )
}
