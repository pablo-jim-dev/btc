interface RankRowProps {
  position: number
  name: string
  detail?: string
}

/** Símbolo "Resultados / Puesto" (3:30). Va dentro de un `<ol>`. */
export const RankRow = ({ position, name, detail }: RankRowProps) => (
  <li className='grid min-h-[3.4375rem] grid-cols-[1.875rem_minmax(0,1fr)_minmax(0,1.6fr)] items-center gap-[0.9375rem] rounded-row border border-line bg-rust px-[0.9375rem] py-2'>
    <span className='font-condensed text-rank-position font-bold text-gold'>
      {String(position).padStart(2, '0')}
    </span>
    <span className='line-clamp-2 text-rank-name font-bold wrap-break-word text-text'>{name}</span>
    {detail && <span className='line-clamp-2 text-rank-detail text-muted'>{detail}</span>}
  </li>
)
