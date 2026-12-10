import { useId, type ComponentProps } from 'react'
import { cn } from './cn'
import { ErrorText } from './ErrorText'

interface TextFieldProps extends ComponentProps<'input'> {
  label: string
  error?: string
}

/** Símbolo "Formulario / Campo" (3:26). 16 px en el input evita el zoom de iOS. */
export const TextField = ({
  label,
  error,
  id,
  className,
  'aria-describedby': describedBy,
  'aria-invalid': isInvalid,
  ...props
}: TextFieldProps) => {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <label htmlFor={inputId} className='text-label text-text'>
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : isInvalid}
        aria-describedby={cn(describedBy, error && errorId) || undefined}
        className='h-11 w-full rounded-field border border-line bg-rust px-3 text-input text-text placeholder:text-muted focus-visible:border-gold focus-visible:outline-2 focus-visible:outline-gold aria-invalid:border-red'
        {...props}
      />
      {error && <ErrorText id={errorId}>{error}</ErrorText>}
    </div>
  )
}
