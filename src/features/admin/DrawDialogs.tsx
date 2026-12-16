import { ConfirmDialog } from './ConfirmDialog'
import { formatDateTime, plural } from './format'
import type { useDrawFlow } from './useDrawFlow'

interface DrawDialogsProps {
  flow: ReturnType<typeof useDrawFlow>
  winners: number
}

type Flow = ReturnType<typeof useDrawFlow>

const FirstStep = ({ flow, winners }: DrawDialogsProps) => (
  <ConfirmDialog
    title='Realizar el sorteo'
    confirmLabel='Continuar'
    onConfirm={flow.next}
    onCancel={flow.cancel}
  >
    <p>
      Los premios se asignan por puntuación entre quienes jugaron y están en la lista: la más alta
      recibe el premio 1. Saldrán <strong>{plural(winners, 'ganador', 'ganadores')}</strong>.
    </p>
  </ConfirmDialog>
)

const SecondStep = ({ flow }: { flow: Flow }) => (
  <ConfirmDialog
    title='Última confirmación'
    confirmLabel='Sortear ahora'
    isPending={flow.isPending}
    onConfirm={() => flow.run(false)}
    onCancel={flow.cancel}
  >
    <p>Quien juegue o se añada a la lista después no entrará en este sorteo.</p>
  </ConfirmDialog>
)

const RedrawStep = ({ flow, existingAt }: { flow: Flow; existingAt: string | null }) => (
  <ConfirmDialog
    title='Ya hay un sorteo'
    confirmLabel='Anular y sortear de nuevo'
    isDanger
    isPending={flow.isPending}
    onConfirm={() => flow.run(true)}
    onCancel={flow.cancel}
  >
    <p>
      {existingAt ? `Hay un sorteo (${formatDateTime(existingAt)}). ` : 'Ya existe un sorteo. '}
      Sortear de nuevo <strong>anula el anterior</strong>: sus ganadores dejan de valer, aunque ya
      se hayan anunciado.
    </p>
  </ConfirmDialog>
)

/** Cada paso es un componente distinto: al cambiar, el foco vuelve a "Cancelar". */
export const DrawDialogs = ({ flow, winners }: DrawDialogsProps) => {
  const { step } = flow
  if (step.name === 'first') return <FirstStep flow={flow} winners={winners} />
  if (step.name === 'second') return <SecondStep flow={flow} />
  if (step.name === 'redraw') return <RedrawStep flow={flow} existingAt={step.existingAt} />
  return null
}
