import { shakeIcon } from '@/assets'
import { Title } from '@/ui/Title'

interface RoundPanelProps {
  /** Solo decide el mensaje: la cantidad de golpes no se muestra al participante. */
  hasHit: boolean
  secondsLeft: number
}

/** Marcador de la ronda: el icono de agitar y los segundos que quedan. */
export const RoundPanel = ({ hasHit, secondsLeft }: RoundPanelProps) => (
  <>
    <div className='mt-8 flex items-center justify-center gap-8'>
      <img src={shakeIcon} alt='' width={96} height={96} />
      <p className='text-center'>
        <span data-testid='seconds' className='block font-display text-stat text-pale tabular-nums'>
          {secondsLeft}
        </span>
        <span className='font-condensed text-eyebrow text-gold uppercase'>segundos</span>
      </p>
    </div>
    <Title className='mt-5.5 text-title-xs'>
      {hasHit ? '¡Sigue agitando!' : '¡Agita tu celular para romper la piñata!'}
    </Title>
  </>
)
