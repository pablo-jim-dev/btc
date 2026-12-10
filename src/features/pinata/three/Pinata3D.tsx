import { PerformanceMonitor } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { NeutralToneMapping } from 'three'
import { detectViewMode } from '@/app/viewMode'
import { PINATA_IMAGES } from '@/assets'
import { cn } from '@/ui/cn'
import { stageFromDamage } from '../damage'
import type { Pinata3DProps } from '../types'
import { usePrefersReducedMotion } from '../usePrefersReducedMotion'
import { CAMERA } from './motion/camera'
import {
  type DeviceHints,
  fpsBounds,
  initialQuality,
  type QualityEvent,
  QUALITY_TIERS,
  qualityReducer,
} from './motion/quality'
import { PinataScene, type PinataSceneProps } from './scene/PinataScene'
import { Stage } from './scene/Stage'

const FRAMES_BEFORE_READY = 2

const GL_OPTIONS = {
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
  toneMapping: NeutralToneMapping,
} as const

const readHints = (isDesktop: boolean): DeviceHints => ({
  isDesktop,
  cores: navigator.hardwareConcurrency,
  memoryGb: (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
})

/** El navegador puede tirar el contexto WebGL (poca memoria, GPU reiniciada): se pasa a la 2D. */
const ContextLossWatcher = ({ onLost }: { onLost: () => void }) => {
  const canvas = useThree((state) => state.gl.domElement)
  useEffect(() => {
    canvas.addEventListener('webglcontextlost', onLost)
    return () => canvas.removeEventListener('webglcontextlost', onLost)
  }, [canvas, onLost])
  return null
}

/** Avisa cuando ya hay frames pintados (hasta entonces se ve la imagen 2D debajo). */
const FirstFrames = ({ onReady }: { onReady: () => void }) => {
  const frames = useRef(0)
  useFrame(() => {
    frames.current += 1
    if (frames.current === FRAMES_BEFORE_READY) onReady()
  })
  return null
}

/** Nivel de calidad según el equipo y el frame rate; sin nivel que aguante, pide la 2D. */
const useQuality = (isDesktop: boolean, onFallback: Pinata3DProps['onFallback']) => {
  const [quality, dispatch] = useReducer(qualityReducer, isDesktop, (desktop: boolean) =>
    initialQuality(readHints(desktop)),
  )
  useEffect(() => {
    if (quality.shouldFallback) onFallback('low-performance')
  }, [quality.shouldFallback, onFallback])
  return { tier: QUALITY_TIERS[quality.tier] ?? QUALITY_TIERS[0], dispatch }
}

interface PinataCanvasProps extends Omit<PinataSceneProps, 'isReducedMotion'> {
  hasShadows: boolean
  onQuality: (event: QualityEvent) => void
  onContextLost: () => void
  onReady: () => void
}

/**
 * Más grande que la caja (CANVAS_OVERSCAN) para que el vaivén y la explosión no se corten, y con
 * los bordes fundidos: lo que llegue al límite del canvas se desvanece en vez de cortarse.
 */
const PinataCanvas = ({
  hasShadows,
  onQuality,
  onContextLost,
  onReady,
  ...scene
}: PinataCanvasProps) => {
  const isReducedMotion = usePrefersReducedMotion()
  return (
    <div
      aria-hidden
      className='pointer-events-none absolute -inset-[15%] mask-x-from-88% mask-y-from-90%'
    >
      <Canvas
        dpr={[1, scene.tier.maxDpr]}
        camera={{
          fov: CAMERA.fov,
          near: CAMERA.near,
          far: CAMERA.far,
          position: [...CAMERA.hanging.position],
        }}
        gl={GL_OPTIONS}
      >
        <ContextLossWatcher onLost={onContextLost} />
        <FirstFrames onReady={onReady} />
        {/* Sin `flipflops`: drei dejaría de medir para siempre; el bloqueo lo lleva el reducer. */}
        <PerformanceMonitor
          bounds={fpsBounds}
          onDecline={() => onQuality('decline')}
          onIncline={() => onQuality('incline')}
        >
          <Stage hasShadows={hasShadows} />
          <PinataScene {...scene} isReducedMotion={isReducedMotion} />
        </PerformanceMonitor>
      </Canvas>
    </div>
  )
}

/**
 * Piñata 3D (chunk aparte). Baja de calidad si el frame rate cae y se rinde (`onFallback`) si ni
 * la más barata aguanta o si se pierde el contexto: `Pinata` pinta entonces la 2D.
 */
const Pinata3D = ({ damage, hitSignal, broken, className, onFallback }: Pinata3DProps) => {
  const [isDesktop] = useState(() => detectViewMode(window.location.search) === 'desktop')
  const { tier, dispatch } = useQuality(isDesktop, onFallback)
  const [isReady, setReady] = useState(false)
  const stage = broken ? 'broken' : stageFromDamage(damage)
  const handleContextLost = useCallback(() => onFallback('context-lost'), [onFallback])
  const handleReady = useCallback(() => setReady(true), [])

  return (
    <div
      role='img'
      aria-label={broken ? 'Piñata rota' : 'Piñata'}
      data-stage={stage}
      data-renderer='3d'
      data-quality={tier.name}
      className={cn('relative mx-auto aspect-square shrink-0', className)}
    >
      {!isReady && (
        <img
          {...PINATA_IMAGES[stage]}
          sizes='18rem'
          alt=''
          draggable={false}
          className='absolute inset-0 size-full object-contain'
        />
      )}
      <PinataCanvas
        damage={damage}
        hitSignal={hitSignal}
        broken={broken}
        tier={tier}
        hasShadows={isDesktop && tier.hasShadows}
        onQuality={dispatch}
        onContextLost={handleContextLost}
        onReady={handleReady}
      />
    </div>
  )
}

export default Pinata3D
