import { Component, type ReactNode } from 'react'
import type { FallbackReason } from './fallback'
import { ChunkLoadError } from './loadPinata3D'

interface PinataBoundaryProps {
  /** La piñata 2D con las mismas props: el juego sigue sin enterarse. */
  fallback: ReactNode
  onError: (reason: FallbackReason) => void
  children: ReactNode
}

interface PinataBoundaryState {
  hasError: boolean
}

/** Cualquier error del 3D (descarga, shader, three) acaba en la piñata 2D, nunca en pantalla rota. */
export class PinataBoundary extends Component<PinataBoundaryProps, PinataBoundaryState> {
  state: PinataBoundaryState = { hasError: false }

  static getDerivedStateFromError(): PinataBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: unknown): void {
    this.props.onError(error instanceof ChunkLoadError ? 'chunk-error' : 'render-error')
  }

  render(): ReactNode {
    return this.state.hasError ? this.props.fallback : this.props.children
  }
}
