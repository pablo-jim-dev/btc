import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { preloadPinata3D } from '@/features/pinata/loadPinata3D'
import { Arena } from './Arena'
import { attemptStore, type StoredAttempt } from './attemptStore'
import { Instructions } from './Instructions'
import { useGame } from './useGame'

const Round = ({ attempt }: { attempt: StoredAttempt }) => {
  const navigate = useNavigate()
  const game = useGame(attempt)
  const { phase, issue } = game.state

  // Mientras lee las instrucciones se descarga la piñata 3D: al empezar ya está lista.
  useEffect(preloadPinata3D, [])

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
