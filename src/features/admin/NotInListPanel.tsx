import { toast } from 'sonner'
import { useAddAllowed, useAdminParticipants } from '@/lib/api/hooks/admin'
import type { AdminParticipant } from '@/lib/api/schemas/admin'
import { Button } from '@/ui/Button'
import { adminErrorCopy } from './adminErrors'
import { DataTable, type Column } from './DataTable'
import { PagedList } from './PagedList'
import { clampPage, usePagedSearch } from './usePagedSearch'

const NOUN = { one: 'persona', many: 'personas' }
/** Límite del nombre en la lista permitida (docs/API.md). */
const MAX_NAME_LENGTH = 120

const fullName = ({ name, lastname }: AdminParticipant): string => `${name} ${lastname}`

const columns = (
  onAdd: (row: AdminParticipant) => void,
  isAdding: boolean,
): Column<AdminParticipant>[] => [
  { header: 'Nombre', cell: fullName },
  { header: 'Correo', cell: (row) => row.email },
  { header: 'Golpes', cell: (row) => row.score ?? 'Sin terminar' },
  {
    header: 'Acciones',
    isAction: true,
    cell: (row) => (
      <Button
        variant='secondary'
        isBlock={false}
        disabled={isAdding}
        aria-label={`Añadir ${row.email}`}
        onClick={() => onAdd(row)}
        className='min-h-11'
      >
        Añadir
      </Button>
    ),
  },
]

export const NotInListPanel = () => {
  const paging = usePagedSearch()
  const list = useAdminParticipants({ ...paging.params, inAllowlist: false })
  clampPage(list, paging)
  const add = useAddAllowed()

  // `mutateAsync`: un fallo debe avisarse aunque se haya cambiado de pestaña.
  const addToList = (row: AdminParticipant) =>
    add.mutateAsync({ email: row.email, name: fullName(row).slice(0, MAX_NAME_LENGTH) }).then(
      () => toast.success(`${row.email} añadido a la lista`),
      (error: unknown) => toast.error(adminErrorCopy(error)),
    )

  return (
    <>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <p className='text-body text-muted'>No entran al sorteo hasta que estén en la lista.</p>
        <Button variant='secondary' isBlock={false} onClick={() => void list.refetch()}>
          Actualizar
        </Button>
      </div>
      <PagedList
        list={list}
        paging={paging}
        noun={NOUN}
        emptyCopy='Todos los que jugaron están en la lista.'
      >
        {(items) => (
          <DataTable
            label='Jugaron pero no están en la lista'
            columns={columns(addToList, add.isPending)}
            rows={items}
            rowKey={(row) => row.id}
          />
        )}
      </PagedList>
    </>
  )
}
