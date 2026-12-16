import { useState } from 'react'
import { Pinata } from '@/features/pinata/Pinata'
import type { PublicDraw } from '@/lib/api/schemas/draw'
import { Button } from '@/ui/Button'
import { cn } from '@/ui/cn'
import { RankHeader, RankRow } from '@/ui/RankRow'
import { ScreenShell } from '@/ui/ScreenShell'
import { useReveal } from './useReveal'
import { toWinnerPages, type WinnerRow } from './winners'

/** Las filas sin revelar ocupan su sitio (nada salta) pero no se ven ni se leen. */
interface WinnersTableProps {
  rows: readonly WinnerRow[]
  shown: number
  isAnimated: boolean
}

const WinnersTable = ({ rows, shown, isAnimated }: WinnersTableProps) => (
  <ol className='flex flex-col gap-1'>
    {rows.map((row, index) => (
      <RankRow
        key={row.position}
        {...row}
        className={cn(
          index >= shown && 'invisible',
          index < shown && isAnimated && 'motion-safe:animate-reveal',
        )}
      />
    ))}
  </ol>
)

interface ResultsProps {
  draw: PublicDraw
  onRestart: () => void
}

export const Results = ({ draw, onRestart }: ResultsProps) => {
  const [pages] = useState(() => toWinnerPages(draw.winners))
  const [sizes] = useState(() => pages.map((page) => page.length))
  const { page, shown, isRevisit, hasPrevious, hasNext, next, previous } = useReveal(sizes)

  return (
    <ScreenShell layout='desktop' eyebrow='Ganadores' footerNote='Tabla de ganadores'>
      <div className='flex flex-1 items-center gap-6'>
        <section className='min-w-0 flex-1'>
          <h1 className='font-display text-screen-title text-pale'>Resultados</h1>
          {draw.rehearsal && (
            <p className='mt-2 w-fit rounded-field border border-gold px-3 py-1 font-condensed text-eyebrow text-gold uppercase'>
              Ensayo · no es el sorteo real
            </p>
          )}
          <p className='mt-1 mb-4 text-lead text-muted'>
            Ganadores · de menor a mayor puntuación · Página {page + 1} de{' '}
            {Math.max(pages.length, 1)}
          </p>
          <RankHeader />
          <WinnersTable key={page} rows={pages[page] ?? []} shown={shown} isAnimated={!isRevisit} />
        </section>
        <aside className='flex w-56 flex-col gap-3'>
          <Pinata variant='2d' damage={1} hitSignal={0} broken className='mb-4 w-full' />
          <Button disabled={!hasNext} onClick={next}>
            Siguiente
          </Button>
          <Button variant='secondary' disabled={!hasPrevious} onClick={previous}>
            Anterior
          </Button>
          <Button variant='text' onClick={onRestart}>
            Volver al inicio
          </Button>
        </aside>
      </div>
    </ScreenShell>
  )
}
