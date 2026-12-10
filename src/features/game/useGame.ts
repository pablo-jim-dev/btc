import { useReducer } from 'react'
import { useRestartAttempt } from './useRestartAttempt'
import { attemptStore, hasTimeToPlay, type StoredAttempt } from './attemptStore'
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
  const restart = useRestartAttempt()
  /** Antes de cada ronda: si ya no se podrá enviar, mejor volver a registrarse ahora. */
  const ifStillValid = (play: () => void) => (hasTimeToPlay(attempt) ? play() : restart())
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
    requestSensors: () =>
      ifStillValid(() => {
        dispatch({ type: 'REQUEST_PERMISSION' })
        void requestMotionAccess().then((access) => dispatch({ type: 'PERMISSION_RESULT', access }))
      }),
    startRound: () => dispatch({ type: 'COUNTDOWN_DONE' }),
    replay: () => ifStillValid(() => dispatch({ type: 'REPLAY' })),
  }
}

export type Game = ReturnType<typeof useGame>
