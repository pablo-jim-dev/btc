import type { ComponentProps } from 'react'
import { cn } from './cn'

/** Título western de pantalla. */
export const Title = ({ className, ...props }: ComponentProps<'h1'>) => (
  <h1 className={cn('text-center font-display text-title text-pale', className)} {...props} />
)
