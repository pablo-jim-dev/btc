import { Pinata2D } from './Pinata2D'
import type { PinataProps } from './types'

/** La variante 3D llega en el punto 1.4; hasta entonces `variant` siempre pinta la 2D. */
export const Pinata = (props: PinataProps) => <Pinata2D {...props} />
