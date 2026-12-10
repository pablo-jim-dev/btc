import { damageFromHits } from '@/features/pinata/damage'
import { Pinata } from '@/features/pinata/Pinata'
import { cn } from '@/ui/cn'
import { Countdown } from '@/ui/Countdown'
import { ScreenShell } from '@/ui/ScreenShell'
import { ResultPanel } from './ResultPanel'
import { RoundPanel } from './RoundPanel'
import type { Game } from './useGame'

const LAYOUT = {
  countdown: { eyebrow: 'A punto de empezar', pinata: 'mt-4.5 w-44' },
  playing: { eyebrow: 'Ronda en curso', pinata: 'mt-5 w-[min(17rem,36dvh)]' },
  finished: { eyebrow: 'Partida completada', pinata: 'mt-3.5 w-[min(17.625rem,36dvh)]' },
} as const

/**
 * Cuenta, ronda y resultado comparten pantalla: la piñata queda montada en el mismo sitio
 * para que pueda animar la rotura (y no recrear el canvas 3D del punto 1.4).
 */
export const Arena = ({ game }: { game: Game }) => {
  const { state, hits, secondsLeft, submission, startRound, replay } = game
  const phase = state.phase === 'submitted' ? 'finished' : state.phase
  if (phase === 'idle' || phase === 'permission') return null

  const isFinished = phase === 'finished'
  const count = isFinished ? state.score : phase === 'playing' ? hits : 0

  return (
    <ScreenShell eyebrow={LAYOUT[phase].eyebrow}>
      <div className={cn('flex flex-col', !isFinished && 'touch-none select-none')}>
        {phase === 'playing' && (
          <p className='mt-3.5 text-center font-condensed text-eyebrow text-gold uppercase'>
            Golpes a la piñata
          </p>
        )}
        <Pinata
          variant='2d'
          damage={damageFromHits(count)}
          hitSignal={count}
          broken={isFinished && count > 0}
          className={LAYOUT[phase].pinata}
        />
        {phase === 'countdown' && (
          <>
            <Countdown className='mt-6' onComplete={startRound} />
            <p className='mt-10 text-center text-lead text-muted'>
              Prepárate para golpear la piñata.
            </p>
          </>
        )}
        {phase === 'playing' && <RoundPanel hits={hits} secondsLeft={secondsLeft} />}
        {isFinished && (
          <ResultPanel
            score={state.score}
            isSending={submission.isSending}
            errorMessage={submission.errorMessage}
            onSubmit={() => submission.submit(state.score)}
            onReplay={replay}
          />
        )}
      </div>
    </ScreenShell>
  )
}
