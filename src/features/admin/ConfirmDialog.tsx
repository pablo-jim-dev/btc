import type { ReactNode } from 'react'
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
  const cancel = () => {
    if (!isPending) onCancel()
  }

  return (
    <Modal title={title} onClose={cancel}>
      <div className='mt-3 flex flex-col gap-3 text-body'>{children}</div>
      {error && <ErrorText className='mt-3'>{error}</ErrorText>}
      <div className='mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end'>
        {/* Primero en el DOM: recibe el foco al abrir. */}
        <Button variant='secondary' isBlock={false} disabled={isPending} onClick={cancel}>
          Cancelar
        </Button>
        <Button
          variant={isDanger ? 'danger' : 'primary'}
          isBlock={false}
          disabled={isPending || isConfirmDisabled}
          // El segundo clic de un doble clic no confirma el diálogo que acaba de aparecer.
          onClick={(event) => {
            if (event.detail <= 1) onConfirm()
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}
