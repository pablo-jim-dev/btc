import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'

interface ModalProps {
  title: string
  /** Escape o cierre del navegador. */
  onClose: () => void
  /** Con una petición en curso no se puede cerrar. */
  isBusy?: boolean
  children: ReactNode
}

/** Diálogo propio sobre `<dialog>`: el navegador atrapa el foco y bloquea el resto de la página. */
export const Modal = ({ title, onClose, isBusy = false, children }: ModalProps) => {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  // Efecto de layout: su limpieza corre antes de que React retire el nodo, y solo entonces
  // `close()` devuelve el foco al botón que abrió el diálogo (en un `useEffect` el nodo ya no
  // está y el foco se perdía en `body`).
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // El `cancel` del selector de archivos también burbujea hasta aquí.
        if (event.target !== event.currentTarget) return
        event.preventDefault()
        if (!isBusy) onClose()
      }}
      // El navegador puede cerrarlo igualmente (Escape repetido).
      onClose={(event) => {
        // El `close` del desmontaje llega tarde: si ya se volvió a abrir, no cuenta.
        if (event.currentTarget.open) return
        if (isBusy) event.currentTarget.showModal()
        else onClose()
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
