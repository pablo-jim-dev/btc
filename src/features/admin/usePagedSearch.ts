import { useCallback, useEffect, useState } from 'react'
import { pageCount } from './format'

export const PAGE_SIZE = 25
const SEARCH_DEBOUNCE_MS = 300

/** Texto de búsqueda (inmediato) y los parámetros que se piden (al dejar de teclear). */
export const usePagedSearch = () => {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState({ q: '', page: 1 })

  useEffect(() => {
    const q = search.trim()
    const timer = setTimeout(
      () => setQuery((current) => (current.q === q ? current : { q, page: 1 })),
      SEARCH_DEBOUNCE_MS,
    )
    return () => clearTimeout(timer)
  }, [search])

  const setPage = useCallback((page: number) => setQuery((current) => ({ ...current, page })), [])
  const params = { page: query.page, pageSize: PAGE_SIZE, ...(query.q ? { q: query.q } : {}) }

  return { search, setSearch, setPage, params }
}

interface ListState {
  data: { total: number; pageSize: number } | undefined
  isFetching: boolean
}

/**
 * Al borrar el último de la última página, esa página deja de existir. Solo con datos recién
 * pedidos (la caché puede ser vieja) y desde el componente dueño de la paginación.
 */
export const clampPage = (
  { data, isFetching }: ListState,
  { params, setPage }: ReturnType<typeof usePagedSearch>,
): void => {
  if (!data || isFetching) return
  const pages = pageCount(data.total, data.pageSize)
  if (params.page > pages) setPage(pages)
}
