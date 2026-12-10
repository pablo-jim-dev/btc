import { shakeIcon } from '@/assets'
import { Title } from '@/ui/Title'

const Stat = ({ id, value, label }: { id: string; value: number; label: string }) => (
  <p className='text-center'>
    <span data-testid={id} className='block font-display text-stat text-pale tabular-nums'>
      {value}
    </span>
    <span className='font-condensed text-eyebrow text-gold uppercase'>{label}</span>
  </p>
)

/** Marcador de la ronda: golpes y segundos a los lados del icono de agitar. */
export const RoundPanel = ({ hits, secondsLeft }: { hits: number; secondsLeft: number }) => (
  <>
    <div className='mt-8 grid grid-cols-[1fr_6rem_1fr] items-center'>
      <Stat id='hits' value={hits} label={hits === 1 ? 'golpe' : 'golpes'} />
      <img src={shakeIcon} alt='' width={96} height={96} />
      <Stat id='seconds' value={secondsLeft} label='segundos' />
    </div>
    <Title className='mt-5.5 text-title-xs'>
      {hits === 0 ? '¡Golpea la piñata!' : '¡Sigue golpeando!'}
    </Title>
  </>
)
