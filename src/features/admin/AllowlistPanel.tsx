import { useState } from 'react'
import { toast } from 'sonner'
import { useAllowlist, useDownloadTemplate, useRemoveAllowed } from '@/lib/api/hooks/admin'
import type { AllowedEmail } from '@/lib/api/schemas/admin'
import { Button } from '@/ui/Button'
import { AddAllowedForm } from './AddAllowedForm'
import { ALLOWLIST_IMPORT } from './allowlistImport'
import { adminErrorCopy } from './adminErrors'
import { ConfirmDialog } from './ConfirmDialog'
import { DataTable, type Column } from './DataTable'
import { ImportDialog } from './ImportDialog'
import { PagedList } from './PagedList'
import { clampPage, usePagedSearch } from './usePagedSearch'

const NOUN = { one: 'correo', many: 'correos' }

const columns = (onRemove: (email: string) => void): Column<AllowedEmail>[] => [
  { header: 'Correo', cell: (row) => row.email },
  { header: 'Nombre', cell: (row) => row.name ?? '—' },
  {
    header: 'Acciones',
    isAction: true,
    cell: ({ email }) => (
      <Button
        variant='text'
        isBlock={false}
        aria-label={`Quitar ${email}`}
        onClick={() => onRemove(email)}
        className='min-h-11 px-2!'
      >
        Quitar
      </Button>
    ),
  },
]

const RemoveDialog = ({ email, onClose }: { email: string; onClose: () => void }) => {
  const remove = useRemoveAllowed()

  return (
    <ConfirmDialog
      title='Quitar de la lista'
      confirmLabel='Quitar'
      isDanger
      isPending={remove.isPending}
      error={remove.isError ? adminErrorCopy(remove.error) : undefined}
      onCancel={onClose}
      onConfirm={() => remove.mutate(email, { onSuccess: onClose })}
    >
      <p className='wrap-anywhere'>{email} dejará de ser elegible para el sorteo.</p>
    </ConfirmDialog>
  )
}

const ListActions = () => {
  const [isImporting, setIsImporting] = useState(false)
  const template = useDownloadTemplate()
  // `mutateAsync`: el aviso llega aunque se haya cambiado de pestaña.
  const download = () =>
    template.mutateAsync().catch((error: unknown) => toast.error(adminErrorCopy(error)))

  return (
    <div className='flex flex-col gap-2 sm:flex-row'>
      <Button isBlock={false} onClick={() => setIsImporting(true)}>
        Importar CSV/XLSX
      </Button>
      <Button variant='secondary' isBlock={false} disabled={template.isPending} onClick={download}>
        Descargar plantilla XLSX
      </Button>
      {isImporting && (
        <ImportDialog kind={ALLOWLIST_IMPORT} onClose={() => setIsImporting(false)} />
      )}
    </div>
  )
}

export const AllowlistPanel = () => {
  const paging = usePagedSearch()
  const list = useAllowlist(paging.params)
  clampPage(list, paging)
  const [removing, setRemoving] = useState<string | null>(null)

  return (
    <>
      <ListActions />
      <AddAllowedForm />
      <PagedList list={list} paging={paging} noun={NOUN} emptyCopy='Todavía no hay correos.'>
        {(items) => (
          <DataTable
            label='Lista permitida'
            columns={columns(setRemoving)}
            rows={items}
            rowKey={(row) => row.email}
          />
        )}
      </PagedList>
      {removing && <RemoveDialog email={removing} onClose={() => setRemoving(null)} />}
    </>
  )
}
