/**
 * `sessionStorage` que no rompe la app si el navegador lo bloquea (cookies desactivadas,
 * algunos modos privados): en ese caso el valor vive en memoria mientras dure la página.
 */
const memory = new Map<string, string>()

export const safeStorage = {
  get: (key: string): string | null => {
    try {
      return memory.get(key) ?? sessionStorage.getItem(key)
    } catch {
      return memory.get(key) ?? null
    }
  },
  /** `true` si el valor está en `sessionStorage` y sobrevive a una recarga. */
  isPersisted: (key: string): boolean => {
    try {
      return !memory.has(key) && sessionStorage.getItem(key) !== null
    } catch {
      return false
    }
  },
  set: (key: string, value: string): void => {
    try {
      sessionStorage.setItem(key, value)
      memory.delete(key)
    } catch {
      memory.set(key, value)
    }
  },
  remove: (key: string): void => {
    memory.delete(key)
    try {
      sessionStorage.removeItem(key)
    } catch {
      // Sin almacenamiento no hay nada más que borrar.
    }
  },
} as const
