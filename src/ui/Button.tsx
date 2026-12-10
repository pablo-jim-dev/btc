import type { ComponentProps } from 'react'
import { cn } from './cn'

export type ButtonVariant = 'primary' | 'secondary' | 'text' | 'danger'

/** Símbolos "CTA / *" del Figma (3:17–3:23). El estado deshabilitado es `disabled`. */
const BASE = cn(
  'inline-flex min-h-[3.3125rem] items-center justify-center rounded-cta px-6',
  'font-condensed text-cta uppercase transition-[filter,scale]',
  'enabled:cursor-pointer enabled:hover:brightness-110 enabled:active:scale-[0.98]',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pale',
  'disabled:cursor-not-allowed disabled:border-transparent disabled:bg-rust disabled:text-muted',
)

const VARIANTS: Readonly<Record<ButtonVariant, string>> = {
  primary: 'bg-gold text-ink',
  secondary: 'border border-line bg-rust text-pale',
  text: 'text-gold',
  /** Borrados y anulaciones (panel admin). */
  danger: 'bg-red text-ink',
}

interface ButtonProps extends ComponentProps<'button'> {
  variant?: ButtonVariant
  /** Ocupa todo el ancho (por defecto, como en móvil). */
  isBlock?: boolean
}

export const Button = ({
  variant = 'primary',
  isBlock = true,
  type = 'button',
  className,
  ...props
}: ButtonProps) => (
  <button
    type={type}
    data-variant={variant}
    className={cn(BASE, VARIANTS[variant], isBlock && 'w-full', className)}
    {...props}
  />
)
