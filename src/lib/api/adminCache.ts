import type { QueryClient } from '@tanstack/react-query'
import { adminSession } from './adminSession'
import { queryKeys } from './hooks/queryKeys'

/**
 * Borra los datos del admin (incluyen correos) cuando la sesión se cierra, también si la cierra
 * el servidor con un 401. Devuelve la función para dejar de escuchar.
 */
export const dropAdminCacheOnSignOut = (client: QueryClient): (() => void) =>
  adminSession.subscribe(() => {
    if (adminSession.getToken() === null) client.removeQueries({ queryKey: queryKeys.admin.all })
  })
