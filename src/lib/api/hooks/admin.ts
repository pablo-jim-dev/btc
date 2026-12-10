import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useSyncExternalStore } from 'react'
import { adminSession } from '../adminSession'
import { saveFile } from '../download'
import * as api from '../endpoints/admin'
import type { PageParams, ParticipantsParams } from '../schemas/admin'
import { queryKeys } from './queryKeys'

/** Token actual; cambia al entrar, salir o cuando el servidor lo rechaza. */
export const useAdminToken = (): string | null =>
  useSyncExternalStore(adminSession.subscribe, adminSession.getToken)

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
    enabled: token !== null,
  })
}

export const useAllowlist = (params: PageParams) => {
  const token = useAdminToken()
  return useQuery({
    queryKey: queryKeys.admin.allowlist(params),
    queryFn: ({ signal }) => api.listAllowlist(params, signal),
    enabled: token !== null,
    placeholderData: keepPreviousData,
  })
}

export const useAdminParticipants = (params: ParticipantsParams) => {
  const token = useAdminToken()
  return useQuery({
    queryKey: queryKeys.admin.participants(params),
    queryFn: ({ signal }) => api.listParticipants(params, signal),
    enabled: token !== null,
    placeholderData: keepPreviousData,
  })
}

export const useAdminDraw = () => {
  const token = useAdminToken()
  return useQuery({
    queryKey: queryKeys.admin.draw,
    queryFn: ({ signal }) => api.getAdminDraw(signal),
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

export const useAddAllowed = () => {
  const refresh = useRefresh()
  return useMutation({ mutationFn: api.addAllowed, onSuccess: refresh })
}

export const useRemoveAllowed = () => {
  const refresh = useRefresh()
  return useMutation({ mutationFn: api.removeAllowed, onSuccess: refresh })
}

export const useImportAllowlist = () => {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: api.importAllowlist,
    onSuccess: (report) => (report.dryRun ? undefined : refresh()),
  })
}

export const useRunDraw = () => {
  const refresh = useRefresh()
  return useMutation({ mutationFn: api.runDraw, onSuccess: refresh })
}

export const useResetEvent = () => {
  const client = useQueryClient()
  const refresh = useRefresh()
  return useMutation({
    mutationFn: api.resetEvent,
    onSuccess: () => {
      // El sorteo ya no existe. `removeQueries` no avisa a las vistas montadas; `resetQueries` sí.
      return Promise.all([
        client.resetQueries({ queryKey: queryKeys.admin.draw }),
        client.resetQueries({ queryKey: queryKeys.latestDraw }),
        refresh(),
      ])
    },
  })
}

export const useDownloadTemplate = () =>
  useMutation({ mutationFn: () => api.downloadTemplate().then(saveFile) })

export const useExportDraw = () =>
  useMutation({ mutationFn: () => api.exportDraw().then(saveFile) })
