/** Todo lo que la escena crea una vez (geometrías, materiales, texturas) y libera al desmontar. */
import { type BufferGeometry, type Material, MeshStandardMaterial } from 'three'
import { buildFringes, type FringeStrip } from '../model/fringeLayout'
import {
  createCandyGeometry,
  createConeGeometry,
  createConfettiGeometry,
  createCordGeometry,
  createGlowGeometry,
  createMedallionGeometry,
  createShardGeometry,
  createStripGeometry,
} from '../model/geometry'
import { PIECES } from '../model/layout'
import {
  createCandyMaterial,
  createConfettiMaterial,
  createFringeMaterial,
  createGlowMaterial,
  createPaperMaterial,
  type FringeUniforms,
  type PaperUniforms,
} from '../model/materials'
import { PAPER } from '../model/palette'
import { CONE_TEAR_CENTERS } from '../model/tear'
import { createTextures, type PinataTextures } from '../model/textures'

export interface PieceResources {
  readonly geometry: BufferGeometry
  readonly material: Material
  /** Solo los conos: uniforms del desgarro. */
  readonly tear: PaperUniforms | null
  /** Flecos de esta pieza, de menor a mayor rango (los primeros sobreviven con menos calidad). */
  readonly strips: readonly FringeStrip[]
}

export interface PinataResources {
  readonly textures: PinataTextures
  readonly pieces: readonly PieceResources[]
  readonly strip: BufferGeometry
  readonly fringe: { readonly material: Material; readonly uniforms: FringeUniforms }
  readonly cord: { readonly geometry: BufferGeometry; readonly material: Material }
  readonly candy: { readonly geometry: BufferGeometry; readonly material: Material }
  readonly confetti: { readonly geometry: BufferGeometry; readonly material: Material }
  readonly glow: { readonly geometry: BufferGeometry; readonly material: Material }
  readonly dispose: () => void
}

const byRank = (strips: readonly FringeStrip[], piece: number) =>
  strips.filter((strip) => strip.piece === piece).sort((a, b) => a.rank - b.rank)

const createPieces = (
  textures: PinataTextures,
  strips: readonly FringeStrip[],
): readonly PieceResources[] => {
  const core = createPaperMaterial({ noise: textures.noise, vertexColors: true })
  return PIECES.map((piece, index): PieceResources => {
    if (piece.kind !== 'cone') {
      const geometry =
        piece.kind === 'shard' ? createShardGeometry(piece.index) : createMedallionGeometry()
      return { geometry, material: core.material, tear: null, strips: byRank(strips, index) }
    }
    const paper = createPaperMaterial({
      map: textures.paper,
      noise: textures.noise,
      tearCenter: CONE_TEAR_CENTERS[piece.index] ?? [0.5, 0.6],
    })
    return {
      geometry: createConeGeometry(piece.index),
      material: paper.material,
      tear: paper.uniforms,
      strips: byRank(strips, index),
    }
  })
}

/** El cordel lleva alfa por vértice: se desvanece en el borde de la caja. */
const createCordMaterial = (): Material =>
  new MeshStandardMaterial({
    color: PAPER.cord,
    roughness: 0.95,
    vertexColors: true,
    transparent: true,
  })

const disposeResources = (resources: Omit<PinataResources, 'dispose'>): void => {
  const extras = [resources.cord, resources.candy, resources.confetti, resources.glow]
  const geometries = [
    ...resources.pieces.map((piece) => piece.geometry),
    resources.strip,
    ...extras.map((item) => item.geometry),
  ]
  const materials = new Set<Material>([
    ...resources.pieces.map((piece) => piece.material),
    resources.fringe.material,
    ...extras.map((item) => item.material),
  ])
  geometries.forEach((geometry) => geometry.dispose())
  materials.forEach((material) => material.dispose())
  resources.textures.dispose()
}

export const createPinataResources = (): PinataResources => {
  const textures = createTextures()
  const resources = {
    textures,
    pieces: createPieces(textures, buildFringes()),
    strip: createStripGeometry(),
    fringe: createFringeMaterial(textures.strip),
    cord: { geometry: createCordGeometry(), material: createCordMaterial() },
    candy: { geometry: createCandyGeometry(), material: createCandyMaterial() },
    confetti: { geometry: createConfettiGeometry(), material: createConfettiMaterial() },
    glow: { geometry: createGlowGeometry(), material: createGlowMaterial(textures.glow) },
  }
  return { ...resources, dispose: () => disposeResources(resources) }
}
