import { useEffect, useRef, useState } from 'react'
import { cn } from './cn'

const STEP_MS = 1000

interface CountdownProps {
  from?: number
  onComplete: () => void
  className?: string
}

/** Cuenta 3-2-1 (pantalla "03 · Cuenta regresiva"). Llama a `onComplete` una sola vez. */
export const Countdown = ({ from = 3, onComplete, className }: CountdownProps) => {
  const [value, setValue] = useState(from)
  const onCompleteRef = useRef(onComplete)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (value > 1) setValue(value - 1)
      else onCompleteRef.current()
    }, STEP_MS)
    return () => clearTimeout(timer)
  }, [value])

  return (
    <p
      role='timer'
      aria-live='assertive'
      className={cn('text-center font-display text-countdown text-pale', className)}
    >
      <span key={value} className='inline-block motion-safe:animate-pop'>
        {value}
      </span>
    </p>
  )
}
