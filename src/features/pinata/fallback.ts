/**
 * Si la piñata 3D falla una vez (chunk, render, contexto perdido o rendimiento bajo), el resto de
 * la sesión se usa la 2D: en el evento no se vuelve a arriesgar en el mismo teléfono.
 */
import { useSyncExternalStore } from 'react'
import { safeStorage } from '@/lib/safeStorage'

export const FALLBACK_REASONS = [
  'chunk-error',
  'render-error',
  'context-lost',
  'low-performance',
] as const
export type FallbackReason = (typeof FALLBACK_REASONS)[number]

const STORAGE_KEY = 'btc.pinata.fallback'
const listeners = new Set<() => void>()

const isReason = (value: string | null): value is FallbackReason =>
  FALLBACK_REASONS.some((reason) => reason === value)

const notify = () => listeners.forEach((listener) => listener())

const get = (): FallbackReason | null => {
  const stored = safeStorage.get(STORAGE_KEY)
  return isReason(stored) ? stored : null
}

export const pinataFallback = {
  get,
  /** Guarda el primer motivo (el origen del problema) y avisa a las piñatas montadas. */
  report: (reason: FallbackReason): void => {
    if (get() !== null) return
    safeStorage.set(STORAGE_KEY, reason)
    notify()
  },
  /** Solo para el laboratorio `/dev/pinata`. */
  clear: (): void => {
    safeStorage.remove(STORAGE_KEY)
    notify()
  },
  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
} as const

export const usePinataFallback = (): FallbackReason | null =>
  useSyncExternalStore(pinataFallback.subscribe, pinataFallback.get, () => null)
