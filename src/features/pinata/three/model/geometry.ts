/**
 * Geometrías de la piñata, ya colocadas en espacio estrella: cada pieza se mueve entera con
 * una sola matriz (colgada o volando). Conos y núcleo son huecos, como una piñata de verdad.
 */
import {
  type BufferGeometry,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { BOX_HALF_SIZE, CAMERA } from '../motion/camera'
import {
  CONE_LENGTH,
  coneBase,
  coneRotationZ,
  coreDepthAt,
  SHARD_PHI_LENGTH,
  shardPhiStart,
  STAR,
  starOutline,
} from './layout'
import { FRINGE, PAPER } from './palette'

const CONE_SEGMENTS = { radial: 28, height: 12 } as const
const PROFILE_SAMPLES = 14
const SHARD_SEGMENTS = 18
const CANDY_RADIUS = 0.045

export const triangleCount = (geometry: BufferGeometry): number =>
  (geometry.index?.count ?? geometry.getAttribute('position').count) / 3

const paint = (geometry: BufferGeometry, colorAt: (x: number, y: number) => number) => {
  const position = geometry.getAttribute('position')
  const color = new Color()
  const colors = Array.from({ length: position.count }).flatMap((_, index) =>
    color.setHex(colorAt(position.getX(index), position.getY(index))).toArray(),
  )
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return geometry
}

/** Cono hueco: base dentro del núcleo, costura detrás (u = 0.5 mira a la cámara). */
export const createConeGeometry = (index: number): BufferGeometry => {
  const [x, y, z] = coneBase(index)
  return new ConeGeometry(
    STAR.coneBaseRadius,
    CONE_LENGTH,
    CONE_SEGMENTS.radial,
    CONE_SEGMENTS.height,
    true,
    Math.PI,
  )
    .translate(0, CONE_LENGTH / 2, 0)
    .rotateZ(coneRotationZ(index))
    .translate(x, y, z)
}

/**
 * Perfil del núcleo para el torno, de la cara trasera (y < 0) a la delantera (y > 0) pasando
 * por el borde: en ese orden three calcula las normales hacia fuera.
 */
const coreProfile = (): Vector2[] => {
  const radii = Array.from({ length: PROFILE_SAMPLES + 1 }, (_, sample) =>
    Math.max(0.001, STAR.coreRadius * Math.sin(((sample / PROFILE_SAMPLES) * Math.PI) / 2)),
  )
  const back = radii.map((radius) => new Vector2(radius, -coreDepthAt(radius) * STAR.coreBackRatio))
  const front = radii
    .slice(0, -1)
    .reverse()
    .map((radius) => new Vector2(radius, coreDepthAt(radius)))
  return [...back, ...front]
}

/** Un gajo (1/3) del núcleo: disco dorado y anillo azul, por delante y por detrás. */
export const createShardGeometry = (index: number): BufferGeometry =>
  paint(
    new LatheGeometry(
      coreProfile(),
      SHARD_SEGMENTS,
      shardPhiStart(index),
      SHARD_PHI_LENGTH,
    ).rotateX(Math.PI / 2),
    (x, y) => (Math.hypot(x, y) < STAR.discRadius ? PAPER.gold : PAPER.blue),
  )

const extrudedStar = (outer: number, inner: number, depth: number, z: number, color: number) => {
  const shape = new Shape(starOutline(outer, inner).map(([x, y]) => new Vector2(x, y)))
  const geometry = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 1,
  }).translate(0, 0, z)
  return paint(geometry, () => color)
}

/** Medallión: estrella dorada en relieve sobre una estrella roja algo mayor. */
export const createMedallionGeometry = (): BufferGeometry =>
  mergeGeometries([
    extrudedStar(
      STAR.medallionRimOuter,
      STAR.medallionRimInner,
      0.025,
      STAR.coreDepth - 0.012,
      PAPER.red,
    ),
    extrudedStar(
      STAR.medallionOuter,
      STAR.medallionInner,
      0.04,
      STAR.coreDepth + 0.005,
      FRINGE.gold,
    ),
  ])

/**
 * Cordel: sube de la punta de arriba y se desvanece en el borde de la caja, como en el PNG (el
 * canvas es más grande que la caja y, si no, pisaría el texto de encima).
 */
const CORD = { top: CAMERA.hanging.target[1] + BOX_HALF_SIZE - 0.005, fade: 0.08 } as const

export const createCordGeometry = (): BufferGeometry => {
  const bottom = STAR.tipRadius - 0.04
  const curve = new CatmullRomCurve3([
    new Vector3(0, bottom, 0),
    new Vector3(0.004, (bottom + CORD.top) / 2, 0.003),
    new Vector3(0, CORD.top, 0),
  ])
  const geometry = new TubeGeometry(curve, 12, 0.011, 5, false)
  const positions = geometry.getAttribute('position')
  const colors = Array.from({ length: positions.count }, (_, index) => {
    const alpha = Math.min(1, Math.max(0, (CORD.top - positions.getY(index)) / CORD.fade))
    return [1, 1, 1, alpha]
  }).flat()
  return geometry.setAttribute('color', new Float32BufferAttribute(colors, 4))
}

/** Tira de flecos de 1×1 con el borde pegado en y = 0 (se escala por instancia). */
export const createStripGeometry = (): BufferGeometry =>
  new PlaneGeometry(1, 1, 1, 3).translate(0, -0.5, 0)

/** Caramelo envuelto: cuerpo ovalado y dos puntas retorcidas. */
export const createCandyGeometry = (): BufferGeometry => {
  const body = new SphereGeometry(CANDY_RADIUS, 10, 8).scale(1.45, 1, 1)
  const twist = (side: number) =>
    new ConeGeometry(CANDY_RADIUS * 0.7, CANDY_RADIUS, 7)
      .rotateZ((side * Math.PI) / 2)
      .translate(side * CANDY_RADIUS * 1.9, 0, 0)
  return mergeGeometries([body, twist(-1), twist(1)])
}

export const createConfettiGeometry = (): BufferGeometry => new PlaneGeometry(0.028, 0.04)

export const createGlowGeometry = (): BufferGeometry => new PlaneGeometry(1, 1)
