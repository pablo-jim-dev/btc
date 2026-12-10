import type { ReactNode } from 'react'
import { Button } from '@/ui/Button'
import { TextField } from '@/ui/TextField'
import { pageCount, plural } from './format'
import { Loading, LoadError } from './LoadError'
import type { usePagedSearch } from './usePagedSearch'

interface PagedQuery<T> {
  data: { items: T[]; total: number; page: number; pageSize: number } | undefined
  error: unknown
  isError: boolean
  isPlaceholderData: boolean
  refetch: () => unknown
}

interface PagedListProps<T> {
  list: PagedQuery<T>
  paging: ReturnType<typeof usePagedSearch>
  noun: { one: string; many: string }
  emptyCopy: string
  children: (items: T[]) => ReactNode
}

const Pager = ({
  page,
  pages,
  onPage,
}: {
  page: number
  pages: number
  onPage: (n: number) => void
}) => (
  <div className='flex gap-2'>
    <Button
      variant='secondary'
      isBlock={false}
      disabled={page <= 1}
      onClick={() => onPage(page - 1)}
    >
      Anterior
    </Button>
    <Button
      variant='secondary'
      isBlock={false}
      disabled={page >= pages}
      onClick={() => onPage(page + 1)}
    >
      Siguiente
    </Button>
  </div>
)

/** Buscador + resultados + paginación de un listado del admin. */
export const PagedList = <T,>({ list, paging, noun, emptyCopy, children }: PagedListProps<T>) => {
  const { data, error, isError, isPlaceholderData, refetch } = list
  const { search, setSearch, setPage, params } = paging
  const pages = data ? pageCount(data.total, data.pageSize) : 1
  // Al borrar el último de la última página, esa página deja de existir.
  if (data && !isPlaceholderData && params.page > pages) setPage(pages)

  return (
    <>
      <TextField
        label='Buscar por correo o nombre'
        type='search'
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      {isError && <LoadError error={error} onRetry={() => void refetch()} />}
      {!data && !isError && <Loading />}
      {data?.total === 0 && (
        <p className='text-body text-muted'>{params.q ? 'Sin coincidencias.' : emptyCopy}</p>
      )}
      {data && data.total > 0 && (
        <>
          {children(data.items)}
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <p className='text-label text-muted'>
              Página {params.page} de {pages} · {plural(data.total, noun.one, noun.many)}
            </p>
            <Pager page={params.page} pages={pages} onPage={setPage} />
          </div>
        </>
      )}
    </>
  )
}
