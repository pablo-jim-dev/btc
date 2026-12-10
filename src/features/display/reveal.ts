/** Revelado de ganadores: fila a fila dentro de cada página; el anfitrión pasa de página. */
export interface RevealState {
  readonly sizes: readonly number[]
  readonly page: number
  /** Filas visibles de la página actual. */
  readonly shown: number
  /** Páginas ya reveladas del todo (en orden): al volver no se repite la animación. */
  readonly completed: number
  /** La página actual ya se había revelado: se muestra sin animar. */
  readonly isRevisit: boolean
}

export interface RevealAction {
  type: 'tick' | 'next' | 'previous'
}

export const initReveal = (sizes: readonly number[]): RevealState => ({
  sizes,
  page: 0,
  shown: 0,
  completed: 0,
  isRevisit: false,
})

const sizeOf = (state: RevealState): number => state.sizes[state.page] ?? 0

export const isPageComplete = (state: RevealState): boolean => state.shown >= sizeOf(state)

const show = (state: RevealState, shown: number): RevealState => ({
  ...state,
  shown,
  completed: shown >= sizeOf(state) ? Math.max(state.completed, state.page + 1) : state.completed,
})

const goTo = (state: RevealState, page: number): RevealState => {
  if (page < 0 || page >= state.sizes.length) return state
  const isRevisit = page < state.completed
  return { ...state, page, isRevisit, shown: isRevisit ? (state.sizes[page] ?? 0) : 0 }
}

export const revealReducer = (state: RevealState, { type }: RevealAction): RevealState => {
  if (type === 'previous') return goTo(state, state.page - 1)
  if (!isPageComplete(state)) return show(state, type === 'tick' ? state.shown + 1 : sizeOf(state))
  return type === 'next' ? goTo(state, state.page + 1) : state
}
