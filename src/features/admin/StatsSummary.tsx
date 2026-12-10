import { useAdminStats } from '@/lib/api/hooks/admin'
import type { AdminStats } from '@/lib/api/schemas/admin'
import { Card } from '@/ui/Card'
import { formatDateTime, plural } from './format'
import { Loading, LoadError } from './LoadError'

const figures = (stats: AdminStats) => [
  { label: 'Registrados', value: stats.registered },
  { label: 'Terminaron', value: stats.finished },
  { label: 'En la lista', value: stats.allowlisted },
  { label: 'Elegibles', value: stats.eligible },
  { label: 'Premios', value: stats.prizesActive },
]

const lastDraw = ({ latestDraw }: AdminStats): string =>
  latestDraw
    ? `${plural(latestDraw.winnersCount, 'ganador', 'ganadores')} · ${formatDateTime(latestDraw.createdAt)}`
    : 'Sin sorteo'

const Figure = ({ label, value }: { label: string; value: number | string }) => (
  <Card className='flex flex-col p-3! max-md:nth-5:col-span-2'>
    <dt className='font-condensed text-eyebrow text-gold uppercase'>{label}</dt>
    <dd className='font-condensed text-title-sm font-bold text-pale'>{value}</dd>
  </Card>
)

export const StatsSummary = () => {
  const { data, error, isError, refetch } = useAdminStats()

  return (
    <section aria-label='Resumen' className='flex flex-col gap-3'>
      {isError && <LoadError error={error} onRetry={() => void refetch()} />}
      {!data && !isError && <Loading />}
      {data && (
        <dl className='grid grid-cols-2 gap-2 md:grid-cols-5'>
          {figures(data).map((figure) => (
            <Figure key={figure.label} {...figure} />
          ))}
          <Card className='col-span-full flex flex-wrap items-baseline gap-x-3 p-3!'>
            <dt className='font-condensed text-eyebrow text-gold uppercase'>Último sorteo</dt>
            <dd className='text-body text-pale'>{lastDraw(data)}</dd>
          </Card>
        </dl>
      )}
    </section>
  )
}
