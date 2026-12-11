import { shakeIcon } from '@/assets'
import { Button } from '@/ui/Button'
import { Card } from '@/ui/Card'
import { ErrorText } from '@/ui/ErrorText'
import { ScreenShell } from '@/ui/ScreenShell'
import { Title } from '@/ui/Title'
import type { SensorIssue } from './gameMachine'

const SENSOR_MESSAGES: Readonly<Record<SensorIssue, string>> = {
  denied:
    'Sin acceso al movimiento no se puede jugar. Toca «Reintentar» y elige «Permitir». Si no aparece el aviso, cierra el navegador por completo y vuelve a abrir esta página.',
  unsupported:
    'Este navegador no permite leer el movimiento. Abre la página en Safari o Chrome desde tu celular.',
  'no-data':
    'No recibimos datos del sensor de movimiento. Abre la página en Safari o Chrome de tu celular y vuelve a intentarlo.',
}

interface InstructionsProps {
  durationSec: number
  /** Esperando el permiso o la primera lectura del sensor. */
  isActivating: boolean
  issue: SensorIssue | null
  onStart: () => void
  onBack: () => void
}

export const Instructions = ({
  durationSec,
  isActivating,
  issue,
  onStart,
  onBack,
}: InstructionsProps) => {
  const idleLabel = issue ? 'Reintentar' : 'Comenzar'

  return (
    <ScreenShell eyebrow='Cómo jugar'>
      <img
        src={shakeIcon}
        alt=''
        width={148}
        height={148}
        className='mx-auto mt-1.25 size-[min(9.25rem,18dvh)]'
      />
      <Title className='mt-3 text-title-sm'>Instrucciones</Title>
      <Card className='mt-5.75 text-body text-muted'>
        <p>
          Agita tu celular con fuerza para romper la piñata, como si la golpearas con un garrote.
          Entre más lo agites, más se rompe.
        </p>
        <hr className='my-4 border-line' />
        <p>
          Tienes {durationSec} segundos. Al terminar, toca «Continuar» para registrar tu
          participación.
        </p>
        <p className='mt-4 text-eyebrow tracking-normal text-text'>
          Si tu celular pide acceso al movimiento, toca «Permitir». ¡Y sujétalo bien!
        </p>
      </Card>
      <div className='mt-9 flex flex-col gap-3'>
        {issue && <ErrorText>{SENSOR_MESSAGES[issue]}</ErrorText>}
        <Button onClick={onStart} disabled={isActivating}>
          {isActivating ? 'Activando sensores…' : idleLabel}
        </Button>
        <Button variant='text' onClick={onBack}>
          Volver
        </Button>
      </div>
    </ScreenShell>
  )
}
