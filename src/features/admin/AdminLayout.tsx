import type { ReactNode } from 'react'
import { logoBootsCountry } from '@/assets'
import { Backdrop } from '@/ui/Backdrop'
import { Button } from '@/ui/Button'

interface AdminLayoutProps {
  onLogout?: () => void
  children: ReactNode
}

export const AdminLayout = ({ onLogout, children }: AdminLayoutProps) => (
  <div className='relative isolate min-h-dvh bg-ink'>
    <Backdrop />
    <div className='mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-5 md:px-8'>
      <header className='flex items-center gap-3 border-b border-line pb-3'>
        <img
          src={logoBootsCountry}
          alt='Boots & Country · Fiesta de fin de año'
          width={485}
          height={323}
          className='h-auto w-16 md:w-28'
        />
        <h1 className='mr-auto font-display text-lead whitespace-nowrap text-pale md:text-title-xs'>
          Panel admin
        </h1>
        {onLogout && (
          <Button
            variant='text'
            isBlock={false}
            onClick={onLogout}
            className='px-2! whitespace-nowrap'
          >
            Cerrar sesión
          </Button>
        )}
      </header>
      <main className='flex flex-col gap-5'>{children}</main>
    </div>
  </div>
)
