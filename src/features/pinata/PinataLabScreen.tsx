import { useCallback, useReducer, useState } from 'react'
import { Backdrop } from '@/ui/Backdrop'
import { Button } from '@/ui/Button'
import { Title } from '@/ui/Title'
import { type FallbackReason, pinataFallback, usePinataFallback } from './fallback'
import { LabControls } from './lab/LabControls'
import { env } from '@/config/env'
import { describeRenderer, INITIAL_LAB, LAB_SIZES, labReducer, type LabState } from './lab/labState'
import { useAutoHits } from './lab/useAutoHits'
import { Pinata } from './Pinata'
import { isWebGLAvailable } from './webgl'

const CAPTION = 'font-condensed text-eyebrow text-gold uppercase'

interface LabStageProps {
  state: LabState
  fallback: FallbackReason | null
  onRetry3D: () => void
}

/** La piñata y lo que se está viendo de ella (golpes, daño y con qué se pinta). */
const LabStage = ({ state, fallback, onRetry3D }: LabStageProps) => (
  <section className='flex flex-col items-center gap-4'>
    <Pinata
      key={state.generation}
      variant={state.variant}
      damage={state.damage}
      hitSignal={state.hits}
      broken={state.broken}
      className={LAB_SIZES[state.size].className}
    />
    <p className='text-center text-body text-muted' aria-live='polite'>
      {state.hits} golpes · daño {Math.round(state.damage * 100)} %{state.broken && ' · rota'}
    </p>
    <p className={CAPTION}>
      Se ve:{' '}
      {describeRenderer({
        variant: state.variant,
        fallback,
        hasWebGL: isWebGLAvailable(),
        isEnabled: env.isPinata3DEnabled,
      })}
    </p>
    {fallback && (
      <Button variant='text' isBlock={false} onClick={onRetry3D}>
        Reintentar 3D
      </Button>
    )}
  </section>
)

/**
 * `/dev/pinata` (solo en desarrollo): la piñata del juego con mandos para golpearla, dañarla,
 * romperla y montarla de nuevo (reanudación), en 3D o 2D y en cada tamaño en que se usa.
 */
export const PinataLabScreen = () => {
  const [state, dispatch] = useReducer(labReducer, INITIAL_LAB)
  const [isAutoHitting, setAutoHitting] = useState(false)
  const fallback = usePinataFallback()
  const hit = useCallback(() => dispatch({ type: 'hit' }), [])
  useAutoHits(isAutoHitting && !state.broken, hit)

  const retry3D = () => {
    pinataFallback.clear()
    dispatch({ type: 'remount' })
  }

  return (
    <div className='relative isolate flex min-h-dvh flex-col bg-ink'>
      <Backdrop />
      <header className='flex flex-col items-center gap-2 px-6 pt-8'>
        <p className={CAPTION}>Solo desarrollo</p>
        <Title>Laboratorio de piñata</Title>
      </header>
      <main className='mx-auto grid w-full max-w-5xl flex-1 items-center gap-10 px-6 py-8 md:grid-cols-[1fr_20rem]'>
        <LabStage state={state} fallback={fallback} onRetry3D={retry3D} />
        <LabControls
          state={state}
          dispatch={dispatch}
          isAutoHitting={isAutoHitting}
          onToggleAutoHits={() => setAutoHitting((value) => !value)}
        />
      </main>
    </div>
  )
}
