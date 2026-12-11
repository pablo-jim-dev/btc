import { useEffect, useRef } from 'react'
import { PINATA_IMAGES, PINATA_STAGES } from '@/assets'
import { cn } from '@/ui/cn'
import { stageFromDamage } from './damage'
import type { PinataProps } from './types'
import { prefersReducedMotion } from './usePrefersReducedMotion'

/** Golpe seco hacia un lado (alterna), con rebote y destello: tiene que notarse en cada golpe. */
const hitKeyframes = (side: -1 | 1): Keyframe[] => [
  { transform: 'translateX(0) rotate(0deg) scale(1)', filter: 'brightness(1)' },
  {
    transform: `translateX(${side * 16}%) rotate(${side * 24}deg) scale(0.8, 1.14)`,
    filter: 'brightness(1.6)',
    offset: 0.18,
  },
  {
    transform: `translateX(${-side * 9}%) rotate(${-side * 14}deg) scale(1.08, 0.93)`,
    filter: 'brightness(1.1)',
    offset: 0.48,
  },
  { transform: `translateX(${side * 4}%) rotate(${side * 6}deg) scale(1)`, offset: 0.75 },
  { transform: 'translateX(0) rotate(0deg) scale(1)', filter: 'brightness(1)' },
]
const HIT_DURATION_MS = 320

/** Sacude la piñata cada vez que cambia `hitSignal`. */
const useHitShake = (hitSignal: number, isBroken: boolean) => {
  const ref = useRef<HTMLDivElement>(null)
  const lastSignal = useRef(hitSignal)

  useEffect(() => {
    if (lastSignal.current === hitSignal) return
    lastSignal.current = hitSignal
    if (isBroken || prefersReducedMotion()) return
    const side = hitSignal % 2 === 0 ? -1 : 1
    ref.current?.animate?.(hitKeyframes(side), { duration: HIT_DURATION_MS, easing: 'ease-out' })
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
