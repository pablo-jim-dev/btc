import { describe, expect, it } from 'vitest'
import { gameReducer, initGame, type GameAction, type GameState } from './gameMachine'

const play = (actions: readonly GameAction[], from: GameState = initGame(null)) =>
  actions.reduce(gameReducer, from)

const GRANTED: GameAction = { type: 'PERMISSION_RESULT', access: 'granted' }
const TO_PLAYING: GameAction[] = [
  { type: 'REQUEST_PERMISSION' },
  GRANTED,
  { type: 'COUNTDOWN_DONE' },
]

describe('gameReducer', () => {
  it('walks idle → permission → countdown → playing → finished → submitted', () => {
    const phases: GameAction[] = [
      ...TO_PLAYING,
      { type: 'TIME_UP', score: 42 },
      { type: 'SUBMITTED' },
    ]

    const visited = phases.map((_, i) => play(phases.slice(0, i + 1)).phase)

    expect(visited).toEqual(['permission', 'countdown', 'playing', 'finished', 'submitted'])
    expect(play(phases).score).toBe(42)
  })

  it.each(['denied', 'unsupported', 'no-data'] as const)(
    'stays asking for permission when the sensors are %s',
    (access) => {
      const state = play([{ type: 'REQUEST_PERMISSION' }, { type: 'PERMISSION_RESULT', access }])

      expect(state).toMatchObject({ phase: 'permission', issue: access })
    },
  )

  it('clears the issue when the player retries', () => {
    const state = play([
      { type: 'REQUEST_PERMISSION' },
      { type: 'PERMISSION_RESULT', access: 'denied' },
      { type: 'REQUEST_PERMISSION' },
    ])

    expect(state).toMatchObject({ phase: 'permission', issue: null })
  })

  it('lets the player repeat a round without hits', () => {
    const state = play([...TO_PLAYING, { type: 'TIME_UP', score: 0 }, { type: 'REPLAY' }])

    expect(state).toMatchObject({ phase: 'countdown', score: 0 })
  })

  it('does not repeat a round that scored', () => {
    const finished = play([...TO_PLAYING, { type: 'TIME_UP', score: 3 }])

    expect(gameReducer(finished, { type: 'REPLAY' })).toBe(finished)
  })

  it('never submits an empty score', () => {
    const finished = play([...TO_PLAYING, { type: 'TIME_UP', score: 0 }])

    expect(gameReducer(finished, { type: 'SUBMITTED' })).toBe(finished)
  })

  it.each<GameAction>([
    GRANTED,
    { type: 'COUNTDOWN_DONE' },
    { type: 'TIME_UP', score: 9 },
    { type: 'REPLAY' },
    { type: 'SUBMITTED' },
  ])('ignores $type while idle', (action) => {
    const idle = initGame(null)

    expect(gameReducer(idle, action)).toBe(idle)
  })

  it('resumes on the result when a score was already saved', () => {
    expect(initGame(17)).toEqual({ phase: 'finished', issue: null, score: 17 })
  })
})
