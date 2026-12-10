/** JWT del panel admin: vive solo en la pestaña (sessionStorage), nunca la contraseña. */
const STORAGE_KEY = 'btc.admin.token'

const listeners = new Set<() => void>()
const notify = (): void => listeners.forEach((listener) => listener())

const getToken = (): string | null => sessionStorage.getItem(STORAGE_KEY)

const clear = (): void => {
  sessionStorage.removeItem(STORAGE_KEY)
  notify()
}

export const adminSession = {
  getToken,
  clear,
  setToken: (token: string): void => {
    sessionStorage.setItem(STORAGE_KEY, token)
    notify()
  },
  /** Un 401 tardío de un token viejo no debe cerrar la sesión recién abierta. */
  clearIfCurrent: (token: string): void => {
    if (getToken() === token) clear()
  },
  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
} as const
