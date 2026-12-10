import { useEffect, useRef } from 'react'
import { PINATA_IMAGES, PINATA_STAGES } from '@/assets'
import { cn } from '@/ui/cn'
import { stageFromDamage } from './damage'
import type { PinataProps } from './types'
import { prefersReducedMotion } from './usePrefersReducedMotion'

const HIT_KEYFRAMES: Keyframe[] = [
  { transform: 'rotate(0deg) scale(1)' },
  { transform: 'rotate(-7deg) scale(0.93)' },
  { transform: 'rotate(5deg) scale(1.04)' },
  { transform: 'rotate(0deg) scale(1)' },
]
const HIT_DURATION_MS = 260

/** Sacude la piñata cada vez que cambia `hitSignal`. */
const useHitShake = (hitSignal: number, isBroken: boolean) => {
  const ref = useRef<HTMLDivElement>(null)
  const lastSignal = useRef(hitSignal)

  useEffect(() => {
    if (lastSignal.current === hitSignal) return
    lastSignal.current = hitSignal
    if (isBroken || prefersReducedMotion()) return
    ref.current?.animate?.(HIT_KEYFRAMES, { duration: HIT_DURATION_MS, easing: 'ease-out' })
  }, [hitSignal, isBroken])

  return ref
}

/** Secuencia de imágenes del Figma. Es también la red de seguridad si no hay WebGL. */
export const Pinata2D = ({
  damage,
  hitSignal,
  broken,
  className,
}: Omit<PinataProps, 'variant'>) => {
  const ref = useHitShake(hitSignal, broken)
  const stage = broken ? 'broken' : stageFromDamage(damage)

  return (
    <div
      role='img'
      aria-label={broken ? 'Piñata rota' : 'Piñata'}
      data-stage={stage}
      data-renderer='2d'
      className={cn('relative mx-auto aspect-square shrink-0', className)}
    >
      <div
        className={cn(
          'size-full origin-top',
          broken ? 'motion-safe:animate-pop' : 'motion-safe:animate-sway',
        )}
      >
        <div ref={ref} className='relative size-full'>
          {/* Todas montadas: cambiar de etapa no espera a la red. */}
          {PINATA_STAGES.map((name) => (
            <img
              key={name}
              {...PINATA_IMAGES[name]}
              // En el proyector la caja crece con la ventana (el `rem` de `sizes` no lo sabe).
              sizes='(min-width: 1024px) 30vw, 18rem'
              alt=''
              draggable={false}
              className={cn(
                'absolute inset-0 size-full object-contain',
                name !== stage && 'opacity-0',
              )}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
