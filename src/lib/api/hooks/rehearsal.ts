import { useQuery } from '@tanstack/react-query'
import * as api from '../endpoints/rehearsal'
import { ADMIN_STATS_POLL_MS, NETWORK_MODE, useAdminMutation, useAdminToken } from './admin'
import { queryKeys } from './queryKeys'

export const useRehearsal = () => {
  const token = useAdminToken()
  return useQuery({
    queryKey: queryKeys.admin.rehearsal,
    queryFn: ({ signal }) => api.getRehearsal(signal),
    refetchInterval: ADMIN_STATS_POLL_MS,
    networkMode: NETWORK_MODE,
    enabled: token !== null,
  })
}

export const useStartRehearsal = () => useAdminMutation(api.startRehearsal)

export const useClearRehearsal = () => useAdminMutation(api.clearRehearsal)
