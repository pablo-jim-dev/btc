import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import { LIGHT } from '../model/palette'
import { BURST_ARENA } from '../motion/burst'

interface StageProps {
  /** Sombras de contacto: solo en desktop (cuestan un render extra por frame). */
  hasShadows: boolean
}

/**
 * Iluminación como el hero del Figma: luz principal cálida desde arriba a la izquierda y
 * contraluces rojo (abajo izquierda) y azul (arriba derecha). El entorno son paneles de luz
 * (`Lightformer`) renderizados una vez: sin HDR que descargar.
 */
export const Stage = ({ hasShadows }: StageProps) => (
  <>
    <ambientLight color={LIGHT.ambient} intensity={0.8} />
    <directionalLight color={LIGHT.key} position={[-2.2, 2.6, 4]} intensity={2.4} />
    <pointLight color={LIGHT.rimRed} position={[-2.2, -1.2, -1.2]} intensity={16} distance={9} />
    <pointLight color={LIGHT.rimBlue} position={[2.2, 1.6, -1.4]} intensity={16} distance={9} />
    <Environment resolution={64} frames={1}>
      <Lightformer
        form='rect'
        color={LIGHT.key}
        intensity={1.4}
        position={[0, 2, 3]}
        scale={[5, 2, 1]}
      />
      <Lightformer
        form='circle'
        color={LIGHT.rimRed}
        intensity={2}
        position={[-3, -1, -2]}
        scale={2}
      />
      <Lightformer
        form='circle'
        color={LIGHT.rimBlue}
        intensity={2}
        position={[3, 1.5, -2]}
        scale={2}
      />
    </Environment>
    {hasShadows && (
      <ContactShadows
        position={[0, BURST_ARENA.floorY + 0.002, 0]}
        scale={4}
        blur={2.4}
        far={3}
        opacity={0.55}
        resolution={256}
        color={LIGHT.shadow}
      />
    )}
  </>
)
