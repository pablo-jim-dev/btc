import { ConfirmDialog } from './ConfirmDialog'
import { formatDateTime, plural } from './format'
import type { useDrawFlow } from './useDrawFlow'

interface DrawDialogsProps {
  flow: ReturnType<typeof useDrawFlow>
  winners: number
}

/** Cada paso tiene su `key`: al cambiar, el foco vuelve a "Cancelar". */
export const DrawDialogs = ({ flow, winners }: DrawDialogsProps) => {
  const { step, cancel, isPending } = flow

  if (step.name === 'first') {
    return (
      <ConfirmDialog
        key='first'
        title='Realizar el sorteo'
        confirmLabel='Continuar'
        onConfirm={flow.next}
        onCancel={cancel}
      >
        <p>
          Se sortearán premios entre quienes jugaron y están en la lista. Saldrán{' '}
          <strong>{plural(winners, 'ganador', 'ganadores')}</strong>.
        </p>
      </ConfirmDialog>
    )
  }
  if (step.name === 'second') {
    return (
      <ConfirmDialog
        key='second'
        title='Última confirmación'
        confirmLabel='Sortear ahora'
        isPending={isPending}
        onConfirm={() => flow.run(false)}
        onCancel={cancel}
      >
        <p>Quien juegue o se añada a la lista después no entrará en este sorteo.</p>
      </ConfirmDialog>
    )
  }
  if (step.name === 'redraw') {
    return (
      <ConfirmDialog
        key='redraw'
        title='Ya hay un sorteo'
        confirmLabel='Anular y sortear de nuevo'
        isDanger
        isPending={isPending}
        onConfirm={() => flow.run(true)}
        onCancel={cancel}
      >
        <p>
          {step.existingAt
            ? `Hay un sorteo (${formatDateTime(step.existingAt)}). `
            : 'Ya existe un sorteo. '}
          Sortear de nuevo <strong>anula el anterior</strong>: sus ganadores dejan de valer, aunque
          ya se hayan anunciado.
        </p>
      </ConfirmDialog>
    )
  }
  return null
}
