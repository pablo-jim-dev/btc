import { useState } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'
import { useRunDraw } from '@/lib/api/hooks/admin'
import { isApiError } from '@/lib/api/errors'
import { plural } from './format'

export type DrawStep =
  | { name: 'idle' }
  | { name: 'first' }
  | { name: 'second' }
  /** El servidor respondió `DRAW_EXISTS`: falta confirmar que se anula el anterior. */
  | { name: 'redraw'; existingAt: string | null }

const drawExistsSchema = z.object({ createdAt: z.string() })

const toRedraw = (details: unknown): DrawStep => {
  const parsed = drawExistsSchema.safeParse(details)
  return { name: 'redraw', existingAt: parsed.success ? parsed.data.createdAt : null }
}

/** Doble confirmación; `confirm: true` solo se envía tras aceptar la anulación. */
export const useDrawFlow = () => {
  const [step, setStep] = useState<DrawStep>({ name: 'idle' })
  const draw = useRunDraw()

  const run = (confirm: boolean) =>
    draw.mutate(
      { confirm },
      {
        onSuccess: ({ winners }) => {
          setStep({ name: 'idle' })
          toast.success(`Sorteo realizado: ${plural(winners.length, 'ganador', 'ganadores')}`)
        },
        onError: (error) =>
          setStep(
            !confirm && isApiError(error, 'DRAW_EXISTS')
              ? toRedraw(error.details)
              : { name: 'idle' },
          ),
      },
    )

  return {
    step,
    run,
    isPending: draw.isPending,
    error: isApiError(draw.error, 'DRAW_EXISTS') ? null : draw.error,
    open: () => {
      draw.reset()
      setStep({ name: 'first' })
    },
    next: () => setStep({ name: 'second' }),
    cancel: () => {
      draw.reset()
      setStep({ name: 'idle' })
    },
  }
}
