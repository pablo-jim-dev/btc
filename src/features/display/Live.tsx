import { Pinata } from '@/features/pinata/Pinata'
import { usePublicStats } from '@/lib/api/hooks/public'
import { Button } from '@/ui/Button'
import { ScreenShell } from '@/ui/ScreenShell'

/** Refresca cada 5 s; si falla conserva la última cifra y sigue intentando. */
const ParticipantCounter = () => {
  const { data, isError } = usePublicStats()

  return (
    <div className='mt-4 flex flex-col items-center'>
      <p className='flex items-baseline gap-4'>
        <span data-testid='participants' className='font-display text-counter text-gold'>
          {data?.registered ?? '—'}
        </span>
        <span className='font-condensed text-result text-pale uppercase'>
          {data?.registered === 1 ? 'participante' : 'participantes'}
        </span>
      </p>
      {data && (
        <p className='text-body text-muted'>
          {data.finished} ya {data.finished === 1 ? 'terminó' : 'terminaron'}
        </p>
      )}
      {isError && (
        <p role='status' className='text-body text-red'>
          Sin conexión con el servidor. Reintentando…
        </p>
      )}
    </div>
  )
}

interface LiveProps {
  onBack: () => void
  onFinish: () => void
}

export const Live = ({ onBack, onFinish }: LiveProps) => (
  <ScreenShell layout='desktop' eyebrow='Ronda en curso' footerNote='Pantalla principal'>
    <div className='flex flex-1 flex-col items-center justify-center text-center'>
      <Pinata damage={0} hitSignal={0} broken={false} className='w-[18rem]' />
      <h1 className='mt-6 font-display text-screen-title text-pale'>¡A romper la piñata!</h1>
      <p className='mt-3 text-screen-lead text-muted'>
        Juega desde tu celular. Cada golpe te acerca a romper la piñata.
      </p>
      <ParticipantCounter />
      <div className='mt-4 flex gap-4'>
        <Button variant='text' isBlock={false} onClick={onBack}>
          Volver al QR
        </Button>
        <Button variant='secondary' isBlock={false} onClick={onFinish}>
          Terminar ronda
        </Button>
      </div>
    </div>
  </ScreenShell>
)
