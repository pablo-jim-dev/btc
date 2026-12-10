import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { Arena } from './Arena'
import { attemptStore, type StoredAttempt } from './attemptStore'
import { Instructions } from './Instructions'
import { useGame } from './useGame'

const Round = ({ attempt }: { attempt: StoredAttempt }) => {
  const navigate = useNavigate()
  const game = useGame(attempt)
  const { phase, issue } = game.state

  if (phase !== 'idle' && phase !== 'permission') return <Arena game={game} />

  return (
    <Instructions
      durationSec={attempt.rules.durationSec}
      isActivating={phase === 'permission' && issue === null}
      issue={issue}
      onStart={game.requestSensors}
      onBack={() => {
        attemptStore.clearAttempt()
        void navigate('/', { replace: true })
      }}
    />
  )
}

export const PlayScreen = () => {
  // Una sola lectura: al enviar se borra el almacenamiento y no debe redirigir.
  const [attempt] = useState(() => attemptStore.loadAttempt())

  return attempt ? <Round attempt={attempt} /> : <Navigate to='/' replace />
}
