import { useEffect, useReducer } from 'react'
import { initReveal, isPageComplete, revealReducer } from './reveal'

export const REVEAL_STEP_MS = 350

const NEXT_KEYS = new Set(['ArrowRight', 'PageDown'])
const PREVIOUS_KEYS = new Set(['ArrowLeft', 'PageUp'])

/** Reloj del revelado y teclado (flechas o mando de presentaciones). */
export const useReveal = (sizes: readonly number[]) => {
  const [state, dispatch] = useReducer(revealReducer, sizes, initReveal)

  useEffect(() => {
    if (isPageComplete(state)) return
    const timer = setTimeout(() => dispatch({ type: 'tick' }), REVEAL_STEP_MS)
    return () => clearTimeout(timer)
  }, [state])

  useEffect(() => {
    const onKeyDown = ({ key }: KeyboardEvent) => {
      if (NEXT_KEYS.has(key)) dispatch({ type: 'next' })
      if (PREVIOUS_KEYS.has(key)) dispatch({ type: 'previous' })
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return {
    page: state.page,
    shown: state.shown,
    isRevisit: state.isRevisit,
    hasPrevious: state.page > 0,
    hasNext: state.page < sizes.length - 1 || !isPageComplete(state),
    next: () => dispatch({ type: 'next' }),
    previous: () => dispatch({ type: 'previous' }),
  }
}
