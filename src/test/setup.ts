import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// jsdom no tiene canvas ni WebGL: getContext responde como un navegador sin soporte (sin el
// aviso "Not implemented" en cada test). La piñata cae así a su variante 2D.
Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
  configurable: true,
  value: () => null,
})

// jsdom tampoco implementa los métodos de <dialog>: basta con el atributo `open` y su evento.
Object.assign(HTMLDialogElement.prototype, {
  showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  },
  close(this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return
    this.removeAttribute('open')
    // Como en el navegador: el evento llega después, no durante la llamada.
    queueMicrotask(() => this.dispatchEvent(new Event('close')))
  },
})

afterEach(() => {
  cleanup()
  sessionStorage.clear()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
