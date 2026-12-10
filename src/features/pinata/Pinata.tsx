import { lazy, Suspense } from 'react'
import { env } from '@/config/env'
import { pinataFallback, usePinataFallback } from './fallback'
import { loadPinata3D } from './loadPinata3D'
import { Pinata2D } from './Pinata2D'
import { PinataBoundary } from './PinataBoundary'
import type { PinataProps } from './types'
import { isWebGLAvailable } from './webgl'

const Pinata3D = lazy(loadPinata3D)

/**
 * Piñata 3D (chunk aparte) con la 2D como red de seguridad: sin WebGL2, mientras se descarga, si
 * falla al cargar o al pintar, si se pierde el contexto o si va lenta. Los golpes y el daño
 * siguen llegando igual a la que esté en pantalla. `VITE_PINATA_3D=off` fuerza la 2D (rollback).
 */
export const Pinata = ({ variant = '3d', ...props }: PinataProps) => {
  const fallback = usePinataFallback()
  const flat = <Pinata2D {...props} />
  const is3D = variant === '3d' && env.isPinata3DEnabled && fallback === null
  if (!is3D || !isWebGLAvailable()) return flat

  return (
    <PinataBoundary fallback={flat} onError={pinataFallback.report}>
      <Suspense fallback={flat}>
        <Pinata3D {...props} onFallback={pinataFallback.report} />
      </Suspense>
    </PinataBoundary>
  )
}
