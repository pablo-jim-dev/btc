/** Móvil o escritorio: puntero táctil o navegador móvil, con override `?view=`. */
import { isMobile } from 'react-device-detect'
import { safeStorage } from '@/lib/safeStorage'

export type ViewMode = 'mobile' | 'desktop'

const STORAGE_KEY = 'btc.view'

interface ViewSignals {
  search: string
  stored: string | null
  hasCoarsePointer: boolean
  isMobileAgent: boolean
}

const asViewMode = (value: string | null): ViewMode | null =>
  value === 'mobile' || value === 'desktop' ? value : null

const overrideFrom = (search: string): ViewMode | null =>
  asViewMode(new URLSearchParams(search).get('view'))

export const resolveViewMode = ({
  search,
  stored,
  hasCoarsePointer,
  isMobileAgent,
}: ViewSignals): ViewMode =>
  overrideFrom(search) ??
  asViewMode(stored) ??
  (hasCoarsePointer || isMobileAgent ? 'mobile' : 'desktop')

/** El override se recuerda en la pestaña porque las rutas siguientes ya no llevan `?view=`. */
export const detectViewMode = (search: string): ViewMode => {
  const override = overrideFrom(search)
  if (override) safeStorage.set(STORAGE_KEY, override)

  return resolveViewMode({
    search,
    stored: safeStorage.get(STORAGE_KEY),
    hasCoarsePointer: window.matchMedia?.('(pointer: coarse)').matches ?? false,
    isMobileAgent: isMobile,
  })
}
