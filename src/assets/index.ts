/** Recursos exportados del Figma, ya optimizados. */
import logoBootsCountry from './brand/logo-boots-country.webp'
import logoBtc from './brand/logo-btc.webp'
import hero1280Avif from './hero/hero-1280.avif'
import hero1280Webp from './hero/hero-1280.webp'
import hero1920Avif from './hero/hero-1920.avif'
import hero1920Webp from './hero/hero-1920.webp'
import hero2720Avif from './hero/hero-2720.avif'
import hero2720Webp from './hero/hero-2720.webp'
import hero768Avif from './hero/hero-768.avif'
import hero768Webp from './hero/hero-768.webp'
import heroMaster from './hero/master.webp'
import shakeIcon from './icons/shake.svg'
import broken480 from './pinata/pinata-broken-480.webp'
import broken960 from './pinata/pinata-broken-960.webp'
import heavy480 from './pinata/pinata-heavy-480.webp'
import heavy960 from './pinata/pinata-heavy-960.webp'
import intact480 from './pinata/pinata-intact-480.webp'
import intact960 from './pinata/pinata-intact-960.webp'
import light480 from './pinata/pinata-light-480.webp'
import light960 from './pinata/pinata-light-960.webp'
import medium480 from './pinata/pinata-medium-480.webp'
import medium960 from './pinata/pinata-medium-960.webp'
import lightingTexture from './textures/lighting.webp'
import paperTexture from './textures/paper.webp'

export { heroMaster, lightingTexture, logoBootsCountry, logoBtc, paperTexture, shakeIcon }

export const HERO = {
  width: 2720,
  height: 1536,
  src: hero1280Webp,
  avifSrcSet: `${hero768Avif} 768w, ${hero1280Avif} 1280w, ${hero1920Avif} 1920w, ${hero2720Avif} 2720w`,
  webpSrcSet: `${hero768Webp} 768w, ${hero1280Webp} 1280w, ${hero1920Webp} 1920w, ${hero2720Webp} 2720w`,
} as const

/** Secuencia de daño: intacta → leve → media → avanzada → rota. */
export const PINATA_STAGES = ['intact', 'light', 'medium', 'heavy', 'broken'] as const
export type PinataStage = (typeof PINATA_STAGES)[number]

const pinata = (small: string, large: string) => ({
  src: small,
  srcSet: `${small} 480w, ${large} 960w`,
})

export const PINATA_IMAGES: Readonly<Record<PinataStage, { src: string; srcSet: string }>> = {
  intact: pinata(intact480, intact960),
  light: pinata(light480, light960),
  medium: pinata(medium480, medium960),
  heavy: pinata(heavy480, heavy960),
  broken: pinata(broken480, broken960),
}
