import { useState } from 'react'
import { useAdminLogout, useAdminToken } from '@/lib/api/hooks/admin'
import { AdminLayout } from './AdminLayout'
import { AdminPanel } from './AdminPanel'
import { Login } from './Login'

export const AdminScreen = () => {
  const token = useAdminToken()
  const signOut = useAdminLogout()
  // Si hubo sesión y desaparece sin pulsar "Cerrar sesión", la rechazó el servidor (401).
  const [hadSession, setHadSession] = useState(token !== null)
  if (token !== null && !hadSession) setHadSession(true)

  const logout = () => {
    setHadSession(false)
    signOut()
  }

  return (
    <AdminLayout onLogout={token === null ? undefined : logout}>
      {token === null ? <Login isExpired={hadSession} /> : <AdminPanel />}
    </AdminLayout>
  )
}
