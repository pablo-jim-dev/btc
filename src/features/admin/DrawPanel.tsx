import { useEffect } from 'react'
import { toast } from 'sonner'
import { useAdminDraw, useAdminStats, useExportDraw } from '@/lib/api/hooks/admin'
import { isApiError } from '@/lib/api/errors'
import { Button } from '@/ui/Button'
import { ErrorText } from '@/ui/ErrorText'
import { adminErrorCopy } from './adminErrors'
import { DrawDialogs } from './DrawDialogs'
import { drawSize, formatDateTime, plural } from './format'
import { Loading, LoadError } from './LoadError'
import { useDrawFlow } from './useDrawFlow'
import { WinnersTable } from './WinnersTable'

const ExportButton = () => {
  const exportDraw = useExportDraw()
  const download = () =>
    exportDraw.mutateAsync().catch((error: unknown) => toast.error(adminErrorCopy(error)))

  return (
    <Button variant='secondary' isBlock={false} disabled={exportDraw.isPending} onClick={download}>
      Exportar XLSX
    </Button>
  )
}

const CurrentDraw = ({ query }: { query: ReturnType<typeof useAdminDraw> }) => {
  const { data, error, isError, refetch } = query
  if (isApiError(error, 'NO_DRAW')) {
    return <p className='text-body text-muted'>Aún no se ha realizado el sorteo.</p>
  }

  return (
    <>
      {isError && <LoadError error={error} onRetry={() => void refetch()} />}
      {!data && !isError && <Loading />}
      {data && (
        <>
          <p className='text-body text-muted'>
            {plural(data.winners.length, 'ganador', 'ganadores')} entre{' '}
            {plural(data.eligibleCount, 'elegible', 'elegibles')} · {formatDateTime(data.createdAt)}
          </p>
          {data.rehearsal && (
            <p className='text-body text-gold'>
              Sorteo de ensayo: no es el real. Su exportación lleva el prefijo «ensayo».
            </p>
          )}
          <WinnersTable winners={data.winners} />
        </>
      )}
    </>
  )
}

/** Las cifras se sondean: si cambia el sorteo (otro dispositivo), se vuelve a pedir. */
const useFollowDraw = (latestId: string | null | undefined, refetch: () => unknown) => {
  useEffect(() => {
    if (latestId !== undefined) void refetch()
  }, [latestId, refetch])
}

export const DrawPanel = () => {
  const { data: stats } = useAdminStats()
  const query = useAdminDraw()
  useFollowDraw(stats && (stats.latestDraw?.id ?? null), query.refetch)
  const flow = useDrawFlow()
  const hasDraw = query.data !== undefined && !isApiError(query.error, 'NO_DRAW')
  const winners = stats ? drawSize(stats) : 0

  return (
    <>
      <div className='flex flex-col gap-2 sm:flex-row'>
        <Button isBlock={false} disabled={winners === 0 || flow.isPending} onClick={flow.open}>
          {hasDraw ? 'Volver a sortear' : 'Realizar sorteo'}
        </Button>
        {hasDraw && <ExportButton />}
      </div>
      {stats && winners === 0 && (
        <p className='text-label text-muted'>Hace falta al menos un elegible y un premio activo.</p>
      )}
      {flow.error && <ErrorText>{adminErrorCopy(flow.error)}</ErrorText>}
      <CurrentDraw query={query} />
      <DrawDialogs flow={flow} winners={winners} />
    </>
  )
}
