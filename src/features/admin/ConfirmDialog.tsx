import { useEffect, useRef, type ReactNode } from 'react'
import { Button } from '@/ui/Button'
import { ErrorText } from '@/ui/ErrorText'
import { Modal } from '@/ui/Modal'

interface ConfirmDialogProps {
  title: string
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
  isDanger?: boolean
  isPending?: boolean
  isConfirmDisabled?: boolean
  error?: string
  children: ReactNode
}

export const ConfirmDialog = ({
  title,
  confirmLabel,
  onConfirm,
  onCancel,
  isDanger = false,
  isPending = false,
  isConfirmDisabled = false,
  error,
  children,
}: ConfirmDialogProps) => {
  // `isPending` llega con un tick de retraso: dos activaciones seguidas (lector de pantalla,
  // automatización) enviarían la acción dos veces. El cerrojo se abre al terminar la petición.
  const hasSent = useRef(false)
  useEffect(() => {
    if (!isPending) hasSent.current = false
  }, [isPending])

  return (
    <Modal title={title} onClose={onCancel} isBusy={isPending}>
      <div className='mt-3 flex flex-col gap-3 text-body'>{children}</div>
      {error && <ErrorText className='mt-3'>{error}</ErrorText>}
      <div className='mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end'>
        {/* Primero en el DOM: recibe el foco al abrir. */}
        <Button variant='secondary' isBlock={false} disabled={isPending} onClick={onCancel}>
          Cancelar
        </Button>
        <Button
          variant={isDanger ? 'danger' : 'primary'}
          isBlock={false}
          disabled={isPending || isConfirmDisabled}
          // El segundo clic de un doble clic no confirma el diálogo que acaba de aparecer.
          onClick={(event) => {
            if (event.detail > 1 || hasSent.current) return
            hasSent.current = true
            onConfirm()
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}
