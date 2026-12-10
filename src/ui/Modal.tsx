import { useEffect, useId, useRef, type ReactNode } from 'react'

interface ModalProps {
  title: string
  /** Escape o cierre del navegador. */
  onClose: () => void
  children: ReactNode
}

/** Diálogo propio sobre `<dialog>`: el navegador atrapa el foco y bloquea el resto de la página. */
export const Modal = ({ title, onClose, children }: ModalProps) => {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      // El `close` del desmontaje llega tarde: si ya se volvió a abrir, no cuenta.
      onClose={(event) => {
        if (!event.currentTarget.open) onClose()
      }}
      className='m-auto max-h-[90dvh] w-[min(32rem,calc(100vw-2rem))] overflow-y-auto rounded-card border border-line bg-ink p-5 text-text backdrop:bg-ink/80'
    >
      <h2 id={titleId} className='font-display text-title-xs text-pale'>
        {title}
      </h2>
      {children}
    </dialog>
  )
}
