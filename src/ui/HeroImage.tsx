import type { ComponentProps } from 'react'
import { HERO } from '@/assets'

type HeroImageProps = Omit<ComponentProps<'img'>, 'src' | 'srcSet' | 'width' | 'height'>

/** Master Graphic de la bienvenida: AVIF/WebP según soporte y ancho de pantalla. */
export const HeroImage = ({ alt = '', sizes = '100vw', ...props }: HeroImageProps) => (
  <picture>
    <source type='image/avif' srcSet={HERO.avifSrcSet} sizes={sizes} />
    <source type='image/webp' srcSet={HERO.webpSrcSet} sizes={sizes} />
    <img
      src={HERO.src}
      alt={alt}
      width={HERO.width}
      height={HERO.height}
      decoding='async'
      {...props}
    />
  </picture>
)
