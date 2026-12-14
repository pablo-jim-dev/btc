import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { saveFile } from '../download'
import * as api from '../endpoints/prizes'
import type { PageParams } from '../schemas/admin'
import { NETWORK_MODE, useAdminMutation, useAdminToken, useImportMutation } from './admin'
import { queryKeys } from './queryKeys'

export const usePrizes = (params: PageParams) => {
  const token = useAdminToken()
  return useQuery({
    queryKey: queryKeys.admin.prizes(params),
    queryFn: ({ signal }) => api.listPrizes(params, signal),
    networkMode: NETWORK_MODE,
    enabled: token !== null,
    placeholderData: keepPreviousData,
  })
}

export const useRemovePrize = () => useAdminMutation(api.removePrize)

export const useImportPrizes = () => useImportMutation(api.importPrizes)

export const useExportPrizes = () =>
  useMutation({ mutationFn: () => api.exportPrizes().then(saveFile) })
