import { Button } from '@/ui/Button'
import { plural } from './format'

interface RehearsalBannerProps {
  plays: number
  /** Ya está en la pestaña Ensayo: no hace falta el atajo. */
  isOnRehearsalTab: boolean
  onOpen: () => void
}

/** Visible en todas las pestañas: las jugadas simuladas bloquean correos reales hasta borrarlas. */
export const RehearsalBanner = ({ plays, isOnRehearsalTab, onOpen }: RehearsalBannerProps) => (
  <section
    role='status'
    aria-label='Ensayo activo'
    className='flex flex-wrap items-center gap-3 rounded-field border border-gold bg-rust p-3'
  >
    <p className='text-body text-pale'>
      <strong className='font-condensed text-gold uppercase'>Ensayo activo</strong> ·{' '}
      {plural(plays, 'jugada simulada', 'jugadas simuladas')} con correos de la lista. Esos correos
      no pueden jugar hasta que termines el ensayo.
    </p>
    {!isOnRehearsalTab && (
      <Button variant='secondary' isBlock={false} onClick={onOpen}>
        Ir a Ensayo
      </Button>
    )}
  </section>
)
