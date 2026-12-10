import { describe, expect, it } from 'vitest'
import { initReveal, isPageComplete, revealReducer, type RevealState } from './reveal'

const run = (state: RevealState, ...types: Array<'tick' | 'next' | 'previous'>) =>
  types.reduce((current, type) => revealReducer(current, { type }), state)

const ticks = (state: RevealState, count: number) =>
  run(state, ...Array.from({ length: count }, () => 'tick' as const))

describe('reveal', () => {
  const start = initReveal([3, 2])

  it('starts on the first page with nothing revealed', () => {
    expect(start).toMatchObject({ page: 0, shown: 0 })
    expect(isPageComplete(start)).toBe(false)
  })

  it('reveals one winner per tick and stops at the end of the page', () => {
    expect(ticks(start, 1).shown).toBe(1)

    const full = ticks(start, 3)

    expect(isPageComplete(full)).toBe(true)
    expect(run(full, 'tick')).toBe(full)
  })

  it('completes the page on the first next and moves on with the second', () => {
    const completed = run(ticks(start, 1), 'next')
    expect(completed).toMatchObject({ page: 0, shown: 3 })

    expect(run(completed, 'next')).toMatchObject({ page: 1, shown: 0 })
  })

  it('does not replay the animation of pages already revealed', () => {
    const second = run(start, 'next', 'next', 'next')
    expect(second).toMatchObject({ page: 1, shown: 2 })

    const back = run(second, 'previous')
    expect(back).toMatchObject({ page: 0, shown: 3 })

    expect(run(back, 'next')).toMatchObject({ page: 1, shown: 2 })
  })

  it('only animates a page on its first reveal', () => {
    const full = ticks(start, 3)
    expect(full.isRevisit).toBe(false)

    expect(run(full, 'next', 'previous').isRevisit).toBe(true)
  })

  it('replays a page that was left half revealed', () => {
    const half = ticks(run(start, 'next', 'next'), 1)

    expect(run(half, 'previous', 'next')).toMatchObject({ page: 1, shown: 0 })
  })

  it('stays inside the first and last page', () => {
    expect(run(start, 'previous')).toBe(start)
    const last = run(start, 'next', 'next', 'next')
    expect(run(last, 'next')).toBe(last)
  })

  it('has nothing to reveal without pages', () => {
    const empty = initReveal([])

    expect(isPageComplete(empty)).toBe(true)
    expect(run(empty, 'next')).toBe(empty)
  })
})
