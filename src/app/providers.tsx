import { QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { Toaster } from 'sonner'
import { dropAdminCacheOnSignOut } from '@/lib/api/adminCache'
import { createQueryClient } from '@/lib/api/queryClient'

const TOAST_DURATION_MS = 6_000

const TOAST_STYLE = {
  background: 'var(--color-rust)',
  border: '1px solid var(--color-line)',
  color: 'var(--color-text)',
  fontFamily: 'var(--font-sans)',
  fontSize: '1rem',
} as const

export const Providers = ({ children }: { children: ReactNode }) => {
  const [queryClient] = useState(() => createQueryClient())

  useEffect(() => dropAdminCacheOnSignOut(queryClient), [queryClient])

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster
        theme='dark'
        position='top-center'
        duration={TOAST_DURATION_MS}
        toastOptions={{ style: TOAST_STYLE, classNames: { error: 'border-red! text-red!' } }}
      />
    </QueryClientProvider>
  )
}
