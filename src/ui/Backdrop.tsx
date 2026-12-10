import { lightingTexture, paperTexture } from '@/assets'

const LAYER = 'absolute inset-0 bg-cover bg-center'

/** Fondo de todas las pantallas: textura + efecto de iluminación sobre `ink`. */
export const Backdrop = () => (
  <div aria-hidden className='pointer-events-none absolute inset-0 -z-10'>
    <div className={`${LAYER} opacity-16`} style={{ backgroundImage: `url("${paperTexture}")` }} />
    <div
      className={`${LAYER} opacity-27`}
      style={{ backgroundImage: `url("${lightingTexture}")` }}
    />
  </div>
)
