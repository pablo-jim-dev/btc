import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useSyncExternalStore } from 'react'
import { adminSession } from '../adminSession'
import { saveFile } from '../download'
import * as api from '../endpoints/admin'
import type { ImportInput, PageParams, ParticipantsParams, RunsParams } from '../schemas/admin'
import { queryKeys } from './queryKeys'

/** Token actual; cambia al entrar, salir o cuando el servidor lo rechaza. */
export const useAdminToken = (): string | null =>
  useSyncExternalStore(adminSession.subscribe, adminSession.getToken)

/** La gente juega mientras el panel está abierto. */
export const ADMIN_STATS_POLL_MS = 10_000
/** Sin red debe fallar (y avisar en pantalla), no quedarse en pausa. */
export const NETWORK_MODE = 'always' as const

export const useAdminLogin = () =>
  useMutation({
    mutationFn: api.login,
    onSuccess: ({ token }) => adminSession.setToken(token),
  })

export const useAdminLogout = () => {
  const client = useQueryClient()
  return useCallback(() => {
    adminSession.clear()
    client.removeQueries({ queryKey: queryKeys.admin.all })
  }, [client])
}

export const useAdminStats = () => {
  const token = useAdminToken()
  return useQuery({
    queryKey: queryKeys.admin.stats,
    queryFn: ({ signal }) => api.getAdminStats(signal),
    refetchInterval: ADMIN_STATS_POLL_MS,
    networkMode: NETWORK_MODE,
    enabled: token !== null,
  })
}

export const useAllowlist = (params: PageParams) => {
  const token = useAdminToken()
  return useQuery({
    queryKey: queryKeys.admin.allowlist(params),
    queryFn: ({ signal }) => api.listAllowlist(params, signal),
    networkMode: NETWORK_MODE,
    enabled: token !== null,
    placeholderData: keepPreviousData,
  })
}

export const useAdminParticipants = (params: ParticipantsParams) => {
  const token = useAdminToken()
  return useQuery({
    queryKey: queryKeys.admin.participants(params),
    queryFn: ({ signal }) => api.listParticipants(params, signal),
    networkMode: NETWORK_MODE,
    enabled: token !== null,
    placeholderData: keepPreviousData,
  })
}

/** Sin `keepPreviousData`: al cambiar de filtro no se ven las filas (ni los botones) del otro. */
export const useRuns = (params: RunsParams) => {
  const token = useAdminToken()
  return useQuery({
    queryKey: queryKeys.admin.runs(params),
    queryFn: ({ signal }) => api.listRuns(params, signal),
    networkMode: NETWORK_MODE,
    enabled: token !== null,
  })
}

export const useAdminDraw = () => {
  const token = useAdminToken()
  return useQuery({
    queryKey: queryKeys.admin.draw,
    queryFn: ({ signal }) => api.getAdminDraw(signal),
    networkMode: NETWORK_MODE,
    enabled: token !== null,
  })
}

/** Invalida todo lo que un cambio del admin puede dejar viejo. */
const useRefresh = () => {
  const client = useQueryClient()
  return useCallback(
    () =>
      Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.admin.all }),
        client.invalidateQueries({ queryKey: queryKeys.public }),
      ]),
    [client],
  )
}

/**
 * Si la petición falla también se refresca: pudo llegar al servidor (red cortada) o los datos ya
 * eran otros (409/404). Sin esperar, para no retrasar el mensaje de error.
 */
export const useAdminMutation = <TInput, TOutput>(
  mutationFn: (input: TInput) => Promise<TOutput>,
) => {
  const refresh = useRefresh()
  return useMutation({ mutationFn, onSuccess: refresh, onError: () => void refresh() })
}

export const useAddAllowed = () => useAdminMutation(api.addAllowed)

export const useRemoveAllowed = () => useAdminMutation(api.removeAllowed)

/** El preview (`dryRun`) no escribe: solo la importación real refresca. */
export const useImportMutation = <TReport extends { dryRun: boolean }>(
  mutationFn: (input: ImportInput) => Promise<TReport>,
) => {
  const refresh = useRefresh()
  return useMutation({
    mutationFn,
    onSuccess: (report) => (report.dryRun ? undefined : refresh()),
    onError: (_error, { dryRun }) => {
      if (!dryRun) void refresh()
    },
  })
}

export const useImportAllowlist = () => useImportMutation(api.importAllowlist)

export const useRunDraw = () => useAdminMutation(api.runDraw)

export const useRestartEvent = () => {
  const client = useQueryClient()
  const refresh = useRefresh()
  return useMutation({
    mutationFn: api.restartEvent,
    onSuccess: () => {
      // Sorteo y participantes ya no son los del evento: se vacían (con `invalidate` la tabla
      // seguiría mostrando a los archivados hasta que llegue la respuesta). `removeQueries` no
      // avisa a las vistas montadas; `resetQueries` sí.
      return Promise.all([
        client.resetQueries({ queryKey: queryKeys.admin.draw }),
        client.resetQueries({ queryKey: queryKeys.admin.participantsAll }),
        refresh(),
      ])
    },
    onError: () => void refresh(),
  })
}

export const useSetRunStatus = () => useAdminMutation(api.setRunStatus)

export const useDeleteRun = () => useAdminMutation(api.deleteRun)

export const useExportRunParticipants = () =>
  useMutation({ mutationFn: (id: string) => api.exportRunParticipants(id).then(saveFile) })

export const useExportRunWinners = () =>
  useMutation({ mutationFn: (id: string) => api.exportRunWinners(id).then(saveFile) })

export const useDownloadTemplate = () =>
  useMutation({ mutationFn: () => api.downloadTemplate().then(saveFile) })

export const useExportDraw = () =>
  useMutation({ mutationFn: () => api.exportDraw().then(saveFile) })

export const useExportParticipants = () =>
  useMutation({ mutationFn: () => api.exportParticipants().then(saveFile) })
