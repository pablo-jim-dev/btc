import { useReducer } from 'react'
import { attemptStore, type StoredAttempt } from './attemptStore'
import { gameReducer, initGame } from './gameMachine'
import { requestMotionAccess } from './motionPermission'
import { useGameTimer } from './useGameTimer'
import { useShakeDetector } from './useShakeDetector'
import { useSubmitScore } from './useSubmitScore'
import { useWakeLock } from './useWakeLock'

/** Une la máquina de estados con el sensor, el reloj y el envío. */
export const useGame = (attempt: StoredAttempt) => {
  const { durationSec, scoreMax } = attempt.rules
  const [state, dispatch] = useReducer(gameReducer, attempt.score, initGame)
  const isPlaying = state.phase === 'playing'

  const { hits, readHits } = useShakeDetector({ isActive: isPlaying, maxHits: scoreMax })
  const secondsLeft = useGameTimer({
    durationSec,
    isRunning: isPlaying,
    onExpire: () => {
      const score = readHits()
      if (score > 0) attemptStore.saveAttempt({ ...attempt, score })
      dispatch({ type: 'TIME_UP', score })
    },
  })
  useWakeLock(isPlaying || state.phase === 'countdown')
  const submission = useSubmitScore({
    attemptToken: attempt.attemptToken,
    onSubmitted: () => dispatch({ type: 'SUBMITTED' }),
  })

  return {
    state,
    hits,
    secondsLeft,
    submission,
    /** Llamar desde el `onClick`: iOS exige que el permiso salga del gesto. */
    requestSensors: () => {
      dispatch({ type: 'REQUEST_PERMISSION' })
      void requestMotionAccess().then((access) => dispatch({ type: 'PERMISSION_RESULT', access }))
    },
    startRound: () => dispatch({ type: 'COUNTDOWN_DONE' }),
    replay: () => dispatch({ type: 'REPLAY' }),
  }
}

export type Game = ReturnType<typeof useGame>
