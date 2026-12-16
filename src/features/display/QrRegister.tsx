import { QRCodeSVG } from 'qrcode.react'
import { shakeIcon } from '@/assets'
import { env } from '@/config/env'
import { Pinata } from '@/features/pinata/Pinata'
import { Button } from '@/ui/Button'
import { Card } from '@/ui/Card'
import { ScreenShell } from '@/ui/ScreenShell'

const CAPTION = 'font-condensed text-eyebrow text-gold uppercase'

/** Generado desde `VITE_PUBLIC_URL`: cambia solo con el despliegue, sin PNG que rehacer. */
const QrCard = () => (
  <Card className='flex flex-col items-center gap-8 py-10'>
    <p className={CAPTION}>Registro móvil</p>
    <div className='rounded-card bg-pale p-2.5'>
      <QRCodeSVG
        value={env.publicUrl}
        title='Código QR para registrarte'
        level='M'
        marginSize={3}
        bgColor='var(--color-text)'
        fgColor='var(--color-ink)'
        className='size-71'
      />
    </div>
    <p className='text-body wrap-anywhere text-muted'>
      {env.publicUrl.replace(/^https?:\/\//, '')}
    </p>
  </Card>
)

interface QrRegisterProps {
  onBack: () => void
  onStart: () => void
}

export const QrRegister = ({ onBack, onStart }: QrRegisterProps) => (
  <ScreenShell layout='desktop' eyebrow='Registro abierto' footerNote='Registro y acceso'>
    <div className='grid flex-1 grid-cols-[minmax(0,1fr)_17rem_31.875rem] items-center gap-4'>
      <section className='flex flex-col items-start'>
        <Button variant='text' isBlock={false} className='-ml-6' onClick={onBack}>
          Volver
        </Button>
        <p className={`${CAPTION} mt-12`}>Participa desde tu celular</p>
        <h1 className='mt-4 font-display text-screen-title text-pale'>
          Escanea
          <br />
          el código
        </h1>
        <p className='mt-4 text-screen-lead text-muted'>
          Rompe la piñata digital de BTC agitando tu celular durante 40 segundos. Los premios son
          para las mejores puntuaciones: la más alta se lleva el premio mayor.
        </p>
        <p className='mt-4 text-body text-muted'>
          Abre la cámara de tu celular y apunta al código para registrarte.
        </p>
        <Button isBlock={false} className='mt-6 w-61' onClick={onStart}>
          Comenzar ronda
        </Button>
      </section>
      <div className='flex flex-col items-center gap-10'>
        <Pinata variant='2d' damage={0} hitSignal={0} broken={false} className='w-full' />
        <img src={shakeIcon} alt='Agita tu celular' className='size-24' />
      </div>
      <QrCard />
    </div>
  </ScreenShell>
)
