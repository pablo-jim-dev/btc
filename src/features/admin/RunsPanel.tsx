import { useState } from 'react'
import { toast } from 'sonner'
import {
  useExportRunParticipants,
  useExportRunWinners,
  useRuns,
  useSetRunStatus,
} from '@/lib/api/hooks/admin'
import type { Run, RunStatus } from '@/lib/api/schemas/admin'
import { Button } from '@/ui/Button'
import { cn } from '@/ui/cn'
import { adminErrorCopy } from './adminErrors'
import { DataTable, type Column } from './DataTable'
import { DeleteRunDialog } from './DeleteRunDialog'
import { formatDateTime } from './format'
import { Loading, LoadError } from './LoadError'

/** Las ejecuciones son pocas (una por reinicio): se piden todas de una vez, sin paginar. */
const RUNS_PAGE_SIZE = 100

const FILTERS: ReadonlyArray<{ status: RunStatus; label: string; emptyCopy: string }> = [
  {
    status: 'executed',
    label: 'Ejecutadas',
    emptyCopy:
      'Aún no hay ejecuciones. Reinicia el evento desde la pestaña Evento para guardar aquí lo jugado.',
  },
  { status: 'archived', label: 'Archivadas', emptyCopy: 'No hay ejecuciones archivadas.' },
]

interface RowActions {
  isBusy: boolean
  onParticipants: (run: Run) => void
  onWinners: (run: Run) => void
  onToggleArchive: (run: Run) => void
  onDelete: (run: Run) => void
}

const columns = (actions: RowActions): Column<Run>[] => [
  { header: 'Ejecución', cell: (run) => `#${run.number}` },
  { header: 'Cerrada', cell: (run) => formatDateTime(run.closedAt) },
  { header: 'Participantes', cell: (run) => run.registered },
  { header: 'Terminaron', cell: (run) => run.finished },
  { header: 'Elegibles', cell: (run) => run.eligible },
  { header: 'Ganadores', cell: (run) => (run.drawAt ? run.winnersCount : 'Sin sorteo') },
  {
    header: 'Acciones',
    isAction: true,
    cell: (run) => (
      <span className='flex flex-wrap justify-end gap-2'>
        <Button
          variant='secondary'
          isBlock={false}
          className='min-h-11'
          disabled={actions.isBusy}
          aria-label={`Participantes de la ejecución ${run.number}`}
          onClick={() => actions.onParticipants(run)}
        >
          Participantes
        </Button>
        <Button
          variant='secondary'
          isBlock={false}
          className='min-h-11'
          disabled={actions.isBusy || !run.drawAt}
          aria-label={`Ganadores de la ejecución ${run.number}`}
          onClick={() => actions.onWinners(run)}
        >
          Ganadores
        </Button>
        <Button
          variant='secondary'
          isBlock={false}
          className='min-h-11'
          disabled={actions.isBusy}
          aria-label={`${run.status === 'archived' ? 'Restaurar' : 'Archivar'} ejecución ${run.number}`}
          onClick={() => actions.onToggleArchive(run)}
        >
          {run.status === 'archived' ? 'Restaurar' : 'Archivar'}
        </Button>
        <Button
          variant='danger'
          isBlock={false}
          className='min-h-11'
          aria-label={`Eliminar ejecución ${run.number}`}
          onClick={() => actions.onDelete(run)}
        >
          Eliminar
        </Button>
      </span>
    ),
  },
]

const FilterButtons = ({
  active,
  onChange,
}: {
  active: RunStatus
  onChange: (status: RunStatus) => void
}) => (
  <div className='flex gap-2'>
    {FILTERS.map(({ status, label }) => (
      <button
        key={status}
        type='button'
        aria-pressed={status === active}
        onClick={() => onChange(status)}
        className={cn(
          'min-h-11 cursor-pointer rounded-cta border border-line px-4 font-condensed text-eyebrow uppercase',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pale',
          status === active ? 'bg-gold text-ink' : 'bg-rust text-pale',
        )}
      >
        {label}
      </button>
    ))}
  </div>
)

export const RunsPanel = () => {
  const [status, setStatus] = useState<RunStatus>('executed')
  const [pendingDelete, setPendingDelete] = useState<Run | null>(null)
  const list = useRuns({ status, pageSize: RUNS_PAGE_SIZE })
  const setRunStatus = useSetRunStatus()
  const exportParticipants = useExportRunParticipants()
  const exportWinners = useExportRunWinners()

  // `mutateAsync`: un fallo debe avisarse aunque se haya cambiado de pestaña.
  const toggleArchive = (run: Run) => {
    const next: RunStatus = run.status === 'archived' ? 'executed' : 'archived'
    const done = next === 'archived' ? 'archivada' : 'restaurada'
    return setRunStatus.mutateAsync({ id: run.id, status: next }).then(
      () => toast.success(`Ejecución ${run.number} ${done}`),
      (error: unknown) => toast.error(adminErrorCopy(error)),
    )
  }
  const download = (run: () => Promise<unknown>) =>
    run().catch((error: unknown) => toast.error(adminErrorCopy(error)))

  const actions: RowActions = {
    isBusy: setRunStatus.isPending || exportParticipants.isPending || exportWinners.isPending,
    onParticipants: (run) => void download(() => exportParticipants.mutateAsync(run.id)),
    onWinners: (run) => void download(() => exportWinners.mutateAsync(run.id)),
    onToggleArchive: (run) => void toggleArchive(run),
    onDelete: setPendingDelete,
  }
  const { data, error, isError, refetch } = list
  const emptyCopy = FILTERS.find((filter) => filter.status === status)?.emptyCopy

  return (
    <>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <p className='text-body text-muted'>
          Cada reinicio del evento guarda lo jugado como una ejecución.
        </p>
        <FilterButtons active={status} onChange={setStatus} />
      </div>
      {isError && <LoadError error={error} onRetry={() => void refetch()} />}
      {!data && !isError && <Loading />}
      {data?.total === 0 && <p className='text-body text-muted'>{emptyCopy}</p>}
      {data && data.total > 0 && (
        <DataTable
          label='Ejecuciones'
          columns={columns(actions)}
          rows={data.items}
          rowKey={(run) => run.id}
        />
      )}
      {pendingDelete && (
        <DeleteRunDialog run={pendingDelete} onClose={() => setPendingDelete(null)} />
      )}
    </>
  )
}
