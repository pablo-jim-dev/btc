import { Navigate, Outlet, useLocation } from 'react-router'
import { detectViewMode } from './viewMode'

/** El flujo del participante es para el móvil: en escritorio se muestra la pantalla principal. */
export const MobileOnly = () => {
  const { search } = useLocation()

  return detectViewMode(search) === 'mobile' ? <Outlet /> : <Navigate to='/display' replace />
}
