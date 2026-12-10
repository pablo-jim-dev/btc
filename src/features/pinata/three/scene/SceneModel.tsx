/**
 * Los objetos de three de la piñata. Sus matrices y visibilidad las escribe `renderFrame` en cada
 * frame (colgadas del péndulo o, rotas, de su cuerpo físico): aquí solo se crean y se registran.
 */
import type { RefObject } from 'react'
import { PIECES } from '../model/layout'
import { LIGHT } from '../model/palette'
import { MAX_BURST_COUNTS } from '../motion/quality'
import type { SceneObjects } from './frame'
import type { PinataResources } from './resources'

interface SceneModelProps {
  resources: PinataResources
  objectsRef: RefObject<SceneObjects>
}

/** Conos, gajos y medallón (cada uno con sus flecos) y el cordel. */
export const PiecesModel = ({ resources, objectsRef }: SceneModelProps) => (
  <>
    {resources.pieces.map((piece, index) => (
      <group
        key={PIECES[index]?.id ?? index}
        name={PIECES[index]?.id}
        matrixAutoUpdate={false}
        ref={(group) => {
          objectsRef.current.pieces[index] = group
        }}
      >
        <mesh geometry={piece.geometry} material={piece.material} />
        <instancedMesh
          args={[resources.strip, resources.fringe.material, Math.max(1, piece.strips.length)]}
          frustumCulled={false}
          ref={(mesh) => {
            objectsRef.current.fringes[index] = mesh
          }}
        />
      </group>
    ))}
    <mesh
      name='cord'
      matrixAutoUpdate={false}
      geometry={resources.cord.geometry}
      material={resources.cord.material}
      ref={(mesh) => {
        objectsRef.current.cord = mesh
      }}
    />
  </>
)

/** Dulces, confeti, halo y destello: invisibles hasta la rotura. */
export const BurstModel = ({ resources, objectsRef }: SceneModelProps) => (
  <>
    <instancedMesh
      name='candies'
      args={[resources.candy.geometry, resources.candy.material, MAX_BURST_COUNTS.candies]}
      frustumCulled={false}
      visible={false}
      ref={(mesh) => {
        objectsRef.current.candies = mesh
      }}
    />
    <instancedMesh
      name='confetti'
      args={[resources.confetti.geometry, resources.confetti.material, MAX_BURST_COUNTS.confetti]}
      frustumCulled={false}
      visible={false}
      ref={(mesh) => {
        objectsRef.current.confetti = mesh
      }}
    />
    <mesh
      name='glow'
      geometry={resources.glow.geometry}
      material={resources.glow.material}
      renderOrder={10}
      visible={false}
      ref={(mesh) => {
        objectsRef.current.glow = mesh
      }}
    />
    <pointLight
      color={LIGHT.flash}
      intensity={0}
      distance={6}
      ref={(light) => {
        objectsRef.current.flash = light
      }}
    />
  </>
)
