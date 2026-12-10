import { ScreenShell } from './ScreenShell'
import { Title } from './Title'

interface PlaceholderScreenProps {
  eyebrow: string
  title: string
  layout?: 'mobile' | 'desktop'
}

/** Provisional: cada punto del roadmap lo sustituye por su pantalla real. */
export const PlaceholderScreen = ({ eyebrow, title, layout }: PlaceholderScreenProps) => (
  <ScreenShell eyebrow={eyebrow} layout={layout}>
    <div className='flex flex-1 flex-col items-center justify-center gap-4 text-center'>
      <Title>{title}</Title>
      <p className='text-body text-muted'>Pantalla en construcción.</p>
    </div>
  </ScreenShell>
)
