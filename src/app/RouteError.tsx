import { Button } from '@/ui/Button'
import { ScreenShell } from '@/ui/ScreenShell'
import { Title } from '@/ui/Title'

/** Fallo al cargar una pantalla (p. ej. un chunk viejo tras desplegar): recargar lo arregla. */
export const RouteError = () => (
  <ScreenShell eyebrow='Ups'>
    <div className='flex flex-1 flex-col items-center justify-center gap-6 text-center'>
      <Title>Algo salió mal</Title>
      <p className='text-body text-muted'>Recarga la página para continuar.</p>
      <Button onClick={() => window.location.reload()}>Recargar</Button>
    </div>
  </ScreenShell>
)
