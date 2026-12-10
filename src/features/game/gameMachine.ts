/** Estados de una partida: idle → permission → countdown → playing → finished → submitted. */
export type GamePhase = 'idle' | 'permission' | 'countdown' | 'playing' | 'finished' | 'submitted'

export type SensorIssue = 'denied' | 'unsupported' | 'no-data'
export type MotionAccess = 'granted' | SensorIssue

export interface GameState {
  readonly phase: GamePhase
  /** Solo en `permission`: por qué no se puede jugar todavía. */
  readonly issue: SensorIssue | null
  readonly score: number
}

export type GameAction =
  | { type: 'REQUEST_PERMISSION' }
  | { type: 'PERMISSION_RESULT'; access: MotionAccess }
  | { type: 'COUNTDOWN_DONE' }
  | { type: 'TIME_UP'; score: number }
  | { type: 'REPLAY' }
  | { type: 'SUBMITTED' }

/** Con una puntuación guardada (recarga antes de enviarla) se vuelve al resultado. */
export const initGame = (savedScore: number | null): GameState => ({
  phase: savedScore === null ? 'idle' : 'finished',
  issue: null,
  score: savedScore ?? 0,
})

/** Las acciones que no tocan en la fase actual se ignoran. */
export const gameReducer = (state: GameState, action: GameAction): GameState => {
  const { phase, score } = state
  switch (action.type) {
    case 'REQUEST_PERMISSION':
      if (phase !== 'idle' && phase !== 'permission') return state
      return { ...state, phase: 'permission', issue: null }
    case 'PERMISSION_RESULT':
      if (phase !== 'permission') return state
      return action.access === 'granted'
        ? { ...state, phase: 'countdown', issue: null }
        : { ...state, issue: action.access }
    case 'COUNTDOWN_DONE':
      return phase === 'countdown' ? { ...state, phase: 'playing' } : state
    case 'TIME_UP':
      return phase === 'playing' ? { ...state, phase: 'finished', score: action.score } : state
    case 'REPLAY':
      return phase === 'finished' && score === 0 ? { ...state, phase: 'countdown' } : state
    case 'SUBMITTED':
      return phase === 'finished' && score > 0 ? { ...state, phase: 'submitted' } : state
  }
}
