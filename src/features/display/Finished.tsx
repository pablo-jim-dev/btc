import { toast } from 'sonner'
import { Pinata } from '@/features/pinata/Pinata'
import { isApiError } from '@/lib/api/errors'
import { useGetOrRunDraw } from '@/lib/api/hooks/public'
import type { PublicDraw } from '@/lib/api/schemas/draw'
import { Button } from '@/ui/Button'
import { ScreenShell } from '@/ui/ScreenShell'

/** Mismo id: pulsar varias veces no apila avisos. */
const TOAST_ID = 'display-draw'

/** Solo si el servidor tiene apagado el sorteo público: nadie ha sorteado todavía desde el panel. */
const notifyDrawError = (error: Error) => {
  if (isApiError(error, 'NO_DRAW')) {
    toast('El sorteo aún no se realiza', { id: TOAST_ID })
    return
  }
  if (isApiError(error, 'NO_ELIGIBLE')) {
    toast.error('Todavía no hay nadie elegible: tienen que jugar y estar en la lista.', {
      id: TOAST_ID,
    })
    return
  }
  if (isApiError(error, 'NO_PRIZES')) {
    toast.error('No hay premios activos para sortear.', { id: TOAST_ID })
    return
  }
  toast.error(error.message, { id: TOAST_ID })
}

interface FinishedProps {
  onBack: () => void
  onResults: (draw: PublicDraw) => void
}

export const Finished = ({ onBack, onResults }: FinishedProps) => {
  const { mutate, isPending } = useGetOrRunDraw()
  const onSuccess = (draw: PublicDraw) => {
    toast.dismiss(TOAST_ID)
    onResults(draw)
  }
  const showResults = () => mutate(undefined, { onSuccess, onError: notifyDrawError })

  return (
    <ScreenShell layout='desktop' eyebrow='Ronda finalizada' footerNote='Resultados'>
      <div className='flex flex-1 flex-col items-center justify-center text-center'>
        <Pinata variant='2d' damage={1} hitSignal={0} broken className='w-[22rem]' />
        <h1 className='mt-2 font-display text-screen-title text-pale'>Terminó la ronda</h1>
        <p className='mt-5 text-screen-lead text-muted'>
          Vamos a descubrir quiénes ganaron el sorteo.
        </p>
        <Button isBlock={false} className='mt-8 w-82' disabled={isPending} onClick={showResults}>
          {isPending ? 'Consultando…' : 'Conocer resultados'}
        </Button>
        <Button variant='text' isBlock={false} className='mt-1' onClick={onBack}>
          Volver
        </Button>
      </div>
    </ScreenShell>
  )
}
