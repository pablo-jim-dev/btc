import { logoBtc } from '@/assets'
import { Pinata } from '@/features/pinata/Pinata'
import { Button } from '@/ui/Button'
import { HeroImage } from '@/ui/HeroImage'

const CAPTION = 'font-condensed text-eyebrow text-gold uppercase'

/** Hero del Figma con sus dos viñetas: zona de lectura a la izquierda y cabecera/pie. */
const Scenery = () => (
  <div aria-hidden className='pointer-events-none absolute inset-0 -z-10'>
    <HeroImage fetchPriority='high' className='size-full object-cover object-right' />
    <div className='absolute inset-0 bg-linear-to-r from-ink/90 via-ink/50 via-40% to-transparent to-68%' />
    <div className='absolute inset-x-0 top-0 h-1/5 bg-linear-to-b from-ink/65 to-transparent' />
    <div className='absolute inset-x-0 bottom-0 h-1/4 bg-linear-to-t from-ink/80 to-transparent' />
  </div>
)

export const Welcome = ({ onStart }: { onStart: () => void }) => (
  <div className='relative isolate flex h-dvh flex-col overflow-hidden bg-ink px-16'>
    <Scenery />
    <header className='flex items-center gap-17 pt-9'>
      <p className={CAPTION}>Fiesta de fin de año</p>
      <Button variant='secondary' isBlock={false} className='min-h-11!' onClick={onStart}>
        Registro por QR
      </Button>
    </header>
    <main className='flex flex-1 flex-col items-start justify-center pb-16'>
      <img src={logoBtc} alt='BTC' width={200} height={94} className='h-auto w-38' />
      <p className={`${CAPTION} mt-15`}>Concurso de fin de año</p>
      <h1 className='mt-5 font-display text-hero text-pale'>
        Piñata <br />
        Digital
      </h1>
      <p className='mt-8 w-96 text-screen-lead text-muted'>
        Participa en nuestro concurso y gana los premios que BTC tiene para ti.
      </p>
      <Button isBlock={false} className='mt-8 w-64' onClick={onStart}>
        Comenzar
      </Button>
    </main>
    {/* Colgada en el hueco del hero, entre el texto y el letrero; el canvas desborda un 15 %. */}
    <div className='absolute top-[13%] left-[29%] -z-10'>
      <Pinata damage={0} hitSignal={0} broken={false} className='w-[21rem]' />
    </div>
  </div>
)
