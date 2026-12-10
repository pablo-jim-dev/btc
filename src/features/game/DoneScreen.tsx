import { useLocation, useNavigate } from 'react-router'
import { Pinata } from '@/features/pinata/Pinata'
import { Button } from '@/ui/Button'
import { ScreenShell } from '@/ui/ScreenShell'
import { Title } from '@/ui/Title'

const hasAlreadyPlayed = (state: unknown): boolean =>
  typeof state === 'object' &&
  state !== null &&
  'alreadyPlayed' in state &&
  state.alreadyPlayed === true

export const DoneScreen = () => {
  const navigate = useNavigate()
  const { state } = useLocation()
  const isRepeat = hasAlreadyPlayed(state)

  return (
    <ScreenShell eyebrow='Fin de la participación'>
      <Pinata variant='2d' damage={1} hitSignal={0} broken className='mt-4.25 w-40.5 opacity-68' />
      <Title className='mt-12 text-title-lg'>
        {isRepeat ? (
          'Ya participaste'
        ) : (
          <>
            Ahora toca <br />
            esperar
          </>
        )}
      </Title>
      <p className='mt-13 px-6 text-center text-lead text-muted'>
        {isRepeat && 'Cada correo participa una sola vez. '}
        Los resultados se anunciarán en la pantalla principal. ¡Mucha suerte!
      </p>
      {isRepeat && (
        <Button variant='text' className='mt-8' onClick={() => void navigate('/')}>
          Volver al registro
        </Button>
      )}
    </ScreenShell>
  )
}
