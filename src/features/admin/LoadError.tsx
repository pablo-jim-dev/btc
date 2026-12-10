import { Button } from '@/ui/Button'
import { ErrorText } from '@/ui/ErrorText'
import { adminErrorCopy } from './adminErrors'

interface LoadErrorProps {
  error: unknown
  onRetry: () => void
}

/** Fallo al pedir datos. Si ya había datos en pantalla, se conservan debajo. */
export const LoadError = ({ error, onRetry }: LoadErrorProps) => (
  <div className='flex flex-wrap items-center gap-3'>
    <ErrorText>{adminErrorCopy(error)}</ErrorText>
    <Button variant='secondary' isBlock={false} onClick={onRetry}>
      Reintentar
    </Button>
  </div>
)

export const Loading = () => (
  <p role='status' className='text-body text-muted'>
    Cargando…
  </p>
)
