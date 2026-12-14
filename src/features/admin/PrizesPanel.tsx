import { useState } from 'react'
import { toast } from 'sonner'
import { useExportPrizes, usePrizes, useRemovePrize } from '@/lib/api/hooks/prizes'
import type { AdminPrize } from '@/lib/api/schemas/prizes'
import { Button } from '@/ui/Button'
import { adminErrorCopy } from './adminErrors'
import { ConfirmDialog } from './ConfirmDialog'
import { DataTable, type Column } from './DataTable'
import { isPastDay } from './format'
import { ImportDialog } from './ImportDialog'
import { PagedList } from './PagedList'
import { PRIZES_IMPORT } from './prizesImport'
import { clampPage, usePagedSearch } from './usePagedSearch'

const NOUN = { one: 'premio', many: 'premios' }

const Validity = ({ value }: { value: string | null }) => {
  if (!value) return '—'
  if (!isPastDay(value)) return value
  return <span className='text-red'>{value} · Vencida</span>
}

const columns = (onRemove: (prize: AdminPrize) => void): Column<AdminPrize>[] => [
  { header: 'N.º', cell: (row) => row.rank },
  { header: 'Hotel', cell: (row) => row.hotel ?? '—' },
  { header: 'Cadena', cell: (row) => row.cadena ?? '—' },
  { header: 'Descripción', cell: (row) => row.descripcion ?? '—' },
  { header: 'Noches', cell: (row) => row.noches ?? '—' },
  { header: 'Vigencia', cell: (row) => <Validity value={row.vigencia} /> },
  {
    header: 'Acciones',
    isAction: true,
    cell: (row) => (
      <Button
        variant='text'
        isBlock={false}
        aria-label={`Quitar premio ${row.rank}`}
        onClick={() => onRemove(row)}
        className='min-h-11 px-2!'
      >
        Quitar
      </Button>
    ),
  },
]

const RemoveDialog = ({ prize, onClose }: { prize: AdminPrize; onClose: () => void }) => {
  const remove = useRemovePrize()

  return (
    <ConfirmDialog
      title='Quitar premio'
      confirmLabel='Quitar'
      isDanger
      isPending={remove.isPending}
      error={remove.isError ? adminErrorCopy(remove.error) : undefined}
      onCancel={onClose}
      onConfirm={() => remove.mutate(prize.rank, { onSuccess: onClose })}
    >
      <p className='wrap-anywhere'>
        El premio {prize.rank} ({prize.hotel ?? prize.descripcion ?? prize.cadena}) no entrará en el
        próximo sorteo.
      </p>
    </ConfirmDialog>
  )
}

const PrizeActions = () => {
  const [isImporting, setIsImporting] = useState(false)
  const download = useExportPrizes()
  // `mutateAsync`: el aviso llega aunque se haya cambiado de pestaña.
  const save = () =>
    download.mutateAsync().catch((error: unknown) => toast.error(adminErrorCopy(error)))

  return (
    <div className='flex flex-col gap-2 sm:flex-row'>
      <Button isBlock={false} onClick={() => setIsImporting(true)}>
        Importar CSV/XLSX
      </Button>
      <Button variant='secondary' isBlock={false} disabled={download.isPending} onClick={save}>
        Descargar premios (XLSX)
      </Button>
      {isImporting && <ImportDialog kind={PRIZES_IMPORT} onClose={() => setIsImporting(false)} />}
    </div>
  )
}

export const PrizesPanel = () => {
  const paging = usePagedSearch()
  const list = usePrizes(paging.params)
  clampPage(list, paging)
  const [removing, setRemoving] = useState<AdminPrize | null>(null)

  return (
    <>
      <PrizeActions />
      <p className='text-label text-muted'>
        Un sorteo ya hecho no cambia: para aplicar cambios de premios hay que volver a sortear.
      </p>
      <PagedList
        list={list}
        paging={paging}
        noun={NOUN}
        searchLabel='Buscar por hotel, cadena o descripción'
        emptyCopy='Todavía no hay premios.'
      >
        {(items) => (
          <DataTable
            label='Premios'
            columns={columns(setRemoving)}
            rows={items}
            rowKey={(row) => String(row.rank)}
          />
        )}
      </PagedList>
      {removing && <RemoveDialog prize={removing} onClose={() => setRemoving(null)} />}
    </>
  )
}
