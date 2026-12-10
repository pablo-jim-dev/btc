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
})
