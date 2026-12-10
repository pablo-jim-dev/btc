import { act, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Modal } from './Modal'

const renderModal = (onClose = vi.fn()) => {
  render(
    <StrictMode>
      <Modal title='Aviso' onClose={onClose}>
        contenido
      </Modal>
    </StrictMode>,
  )
  return { onClose, dialog: screen.getByRole<HTMLDialogElement>('dialog', { name: 'Aviso' }) }
}

describe('Modal', () => {
  it('stays open after the double mount of StrictMode', () => {
    const { dialog, onClose } = renderModal()

    fireEvent(dialog, new Event('close'))

    expect(dialog.open).toBe(true)
    expect(onClose).not.toHaveBeenCalled()
  })

  it('lets the parent decide what Escape does', () => {
    const { dialog, onClose } = renderModal()
    const cancel = new Event('cancel', { cancelable: true })

    fireEvent(dialog, cancel)

    expect(cancel.defaultPrevented).toBe(true)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('notices when the browser closes it anyway', async () => {
    const { dialog, onClose } = renderModal()

    // Antes llega el `close` del doble montaje.
    await act(() => Promise.resolve())

    await act(async () => dialog.close())

    expect(onClose).toHaveBeenCalledOnce()
  })

  it('ignores the cancel of a file picker inside it', () => {
    const onClose = vi.fn()
    render(
      <Modal title='Aviso' onClose={onClose}>
        <input type='file' aria-label='Archivo' />
      </Modal>,
    )

    fireEvent(screen.getByLabelText('Archivo'), new Event('cancel', { bubbles: true }))

    expect(onClose).not.toHaveBeenCalled()
  })

  it('opens again if the browser closes it while busy', async () => {
    const onClose = vi.fn()
    render(
      <Modal title='Aviso' onClose={onClose} isBusy>
        contenido
      </Modal>,
    )
    const dialog = screen.getByRole<HTMLDialogElement>('dialog')

    fireEvent(dialog, new Event('cancel', { cancelable: true }))
    await act(async () => dialog.close())

    expect(dialog.open).toBe(true)
    expect(onClose).not.toHaveBeenCalled()
  })
})
