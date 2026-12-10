import { useEffect, useRef, useState } from 'react'

const TICK_MS = 200

interface Options {
  durationSec: number
  isRunning: boolean
  onExpire: () => void
}

/** Segundos que quedan. Mide contra el reloj: una pestaña congelada no alarga la ronda. */
export const useGameTimer = ({ durationSec, isRunning, onExpire }: Options): number => {
  const [secondsLeft, setSecondsLeft] = useState(durationSec)
  const onExpireRef = useRef(onExpire)

  useEffect(() => {
    onExpireRef.current = onExpire
  }, [onExpire])

  useEffect(() => {
    if (!isRunning) return
    const deadline = Date.now() + durationSec * 1000
    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setSecondsLeft(remaining)
      if (remaining > 0) return
      clearInterval(timer)
      onExpireRef.current()
    }, TICK_MS)

    return () => {
      clearInterval(timer)
      setSecondsLeft(durationSec)
    }
  }, [durationSec, isRunning])

  return secondsLeft
}
