import { Button } from '@/ui/Button'
import { ErrorText } from '@/ui/ErrorText'
import { Title } from '@/ui/Title'

const EmptyRound = ({ onReplay }: { onReplay: () => void }) => (
  <>
    <Title className='mt-2.5'>Sin golpes</Title>
    <p className='mt-5.75 text-center text-result text-muted'>
      No detectamos movimiento. Agita tu celular con más fuerza.
    </p>
    <Button className='mt-8' onClick={onReplay}>
      Repetir
    </Button>
  </>
)

interface ResultPanelProps {
  score: number
  isSending: boolean
  errorMessage: string | null
  onSubmit: () => void
  onReplay: () => void
}

export const ResultPanel = ({
  score,
  isSending,
  errorMessage,
  onSubmit,
  onReplay,
}: ResultPanelProps) => {
  if (score === 0) return <EmptyRound onReplay={onReplay} />
  const idleLabel = errorMessage ? 'Reintentar' : 'Continuar'

  return (
    <>
      <Title className='mt-2.5'>¡Lo lograste!</Title>
      <p className='mt-5.75 text-center text-result text-muted'>Rompiste la piñata.</p>
      <p className='mt-2 text-center font-condensed text-cta text-gold uppercase'>
        {score} {score === 1 ? 'golpe' : 'golpes'}
      </p>
      <div className='mt-6 flex flex-col gap-3'>
        {errorMessage && <ErrorText className='text-center'>{errorMessage}</ErrorText>}
        <Button onClick={onSubmit} disabled={isSending}>
          {isSending ? 'Enviando…' : idleLabel}
        </Button>
      </div>
    </>
  )
}
