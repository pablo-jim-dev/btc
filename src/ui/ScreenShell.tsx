import type { ReactNode } from 'react'
import { logoBootsCountry } from '@/assets'
import { Backdrop } from './Backdrop'
import { cn } from './cn'

const LOGO_ALT = 'Boots & Country · Fiesta de fin de año'
const CAPTION = 'font-condensed text-eyebrow text-gold uppercase'

interface ScreenShellProps {
  layout?: 'mobile' | 'desktop'
  /** Rótulo de la pantalla: bajo el divisor (móvil) o a la derecha de la cabecera (desktop). */
  eyebrow?: string
  /** Solo desktop: texto a la derecha del pie. */
  footerNote?: string
  /** Solo móvil: logo grande (registro). */
  hasLargeLogo?: boolean
  children: ReactNode
}

const Slash = () => <span className='mx-1'> / </span>

const MobileShell = ({ eyebrow, hasLargeLogo, children }: ScreenShellProps) => (
  <div className='mx-auto flex w-full max-w-md flex-1 flex-col px-6 pt-[max(1.0625rem,env(safe-area-inset-top))] pb-[max(1.375rem,env(safe-area-inset-bottom))]'>
    <header className='flex flex-col items-center'>
      <img
        src={logoBootsCountry}
        alt={LOGO_ALT}
        width={485}
        height={323}
        className={cn('h-auto', hasLargeLogo ? 'w-39' : 'w-30')}
      />
      <div aria-hidden className='mt-[0.4375rem] h-px w-full bg-line' />
      {eyebrow && <p className={cn(CAPTION, 'mt-3.5 text-center')}>{eyebrow}</p>}
    </header>
    <main className='flex flex-1 flex-col'>{children}</main>
    <footer className={cn(CAPTION, 'pt-4 text-center')}>
      BTC
      <Slash />
      Boots &amp; Country
    </footer>
  </div>
)

const DesktopShell = ({ eyebrow, footerNote, children }: ScreenShellProps) => (
  <>
    <header className='flex items-center gap-7 px-16 pt-7.5'>
      <img
        src={logoBootsCountry}
        alt={LOGO_ALT}
        width={485}
        height={323}
        className='h-auto w-34.5'
      />
      <p className={CAPTION}>
        BTC
        <Slash />
        Fiesta de fin de año
      </p>
      {eyebrow && <p className={cn(CAPTION, 'ml-auto')}>{eyebrow}</p>}
    </header>
    <main className='flex flex-1 flex-col px-16'>{children}</main>
    <footer className={cn(CAPTION, 'flex justify-between px-16 pt-4 pb-7')}>
      <span>Boots &amp; Country</span>
      <span>{footerNote}</span>
    </footer>
  </>
)

export const ScreenShell = (props: ScreenShellProps) => (
  // `overflow-x-clip` (no `hidden`): recorta sin crear contenedor de scroll. Las esquinas
  // transparentes de la piñata 2D al girar sobresalen y, sin esto, el móvil podía desplazarse.
  <div className='relative isolate flex min-h-dvh flex-col overflow-x-clip bg-ink'>
    <Backdrop />
    {props.layout === 'desktop' ? <DesktopShell {...props} /> : <MobileShell {...props} />}
  </div>
)
