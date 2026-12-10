import type { ComponentProps } from 'react'
import { cn } from './cn'

/** Mensaje de error de un campo o de un formulario. */
export const ErrorText = ({ className, ...props }: ComponentProps<'p'>) => (
  <p role='alert' className={cn('text-label text-red', className)} {...props} />
)
