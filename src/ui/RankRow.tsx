import { cn } from './cn'

/** Misma rejilla en el encabezado y en cada fila: así las cuatro columnas quedan alineadas. */
const COLUMNS =
  'grid grid-cols-[4.5rem_minmax(0,1.4fr)_7rem_minmax(0,1.6fr)] items-center gap-[0.9375rem] px-[0.9375rem]'

export const RankHeader = () => (
  <div className={cn(COLUMNS, 'mb-1.5 font-condensed text-eyebrow text-gold uppercase')}>
    <span>Posición</span>
    <span>Nombre</span>
    <span className='text-right'>Puntuación</span>
    <span>Premio</span>
  </div>
)

interface RankRowProps {
  position: number
  name: string
  score: number
  detail?: string
  className?: string
}

/** Símbolo "Resultados / Puesto" (3:30), compacto: caben 12 en una columna. Va en un `<ol>`. */
export const RankRow = ({ position, name, score, detail, className }: RankRowProps) => (
  <li className={cn(COLUMNS, 'min-h-10 rounded-row border border-line bg-rust py-0.5', className)}>
    <span className='font-condensed text-rank-position font-bold text-gold'>
      {String(position).padStart(2, '0')}
    </span>
    <span className='line-clamp-2 text-rank-name leading-tight font-bold wrap-break-word text-text'>
      {name}
    </span>
    <span
      data-testid='score'
      className='text-right font-condensed text-rank-position font-bold text-pale tabular-nums'
    >
      {score}
    </span>
    <span className='line-clamp-2 text-rank-detail leading-tight text-muted'>{detail}</span>
  </li>
)
