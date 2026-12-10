/**
 * Materiales: papel (desgarro con borde roto y cartón por dentro) y flecos (recorte por
 * alphaTest y aleteo en el vertex shader). Se parte del MeshStandardMaterial de three y se le
 * inyecta código; si un chunk cambia de nombre, falla al compilar y el error boundary pinta la 2D.
 */
import {
  AdditiveBlending,
  Color,
  DoubleSide,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Texture,
  Vector2,
  type WebGLProgramParametersWithUniforms,
} from 'three'
import { LIGHT, PAPER } from './palette'
import { TEAR, TEAR_GLSL, type TearCenter } from './tear'

export const injectShader = (source: string, anchor: string, code: string): string => {
  if (!source.includes(anchor))
    throw new Error(`Piñata 3D: el shader de three ya no tiene ${anchor}`)
  return source.replace(anchor, `${anchor}\n${code}`)
}

export interface PaperUniforms {
  readonly uTear: { value: number }
  readonly uTearCenter: { value: Vector2 }
  readonly uNoise: { value: Texture }
  readonly uInside: { value: Color }
  readonly uEdge: { value: Color }
}

interface PaperOptions {
  readonly map?: Texture
  readonly noise: Texture
  readonly vertexColors?: boolean
  /** Solo los conos se rasgan. */
  readonly tearCenter?: TearCenter
}

const PAPER_FRAGMENT_HEAD = /* glsl */ `
varying vec2 vPaperUv;
uniform float uTear;
uniform vec2 uTearCenter;
uniform sampler2D uNoise;
uniform vec3 uInside;
uniform vec3 uEdge;
${TEAR_GLSL}`

const PAPER_FRAGMENT_BODY = /* glsl */ `
#ifdef BTC_TEAR
if (uTear > 0.0) {
  float btcRadius = uTear * ${TEAR.reach};
  float btcDistance = btcTearDistance(vPaperUv, uTearCenter, uTear, uNoise);
  if (btcDistance < btcRadius) discard;
  float btcEdge = 1.0 - smoothstep(btcRadius, btcRadius + ${TEAR.edge}, btcDistance);
  diffuseColor.rgb = mix(diffuseColor.rgb, uEdge, btcEdge);
}
#endif
if (!gl_FrontFacing) diffuseColor.rgb = uInside;`

export const createPaperMaterial = ({
  map,
  noise,
  vertexColors = false,
  tearCenter,
}: PaperOptions) => {
  const uniforms: PaperUniforms = {
    uTear: { value: 0 },
    uTearCenter: { value: new Vector2(...(tearCenter ?? [0.5, 0.5])) },
    uNoise: { value: noise },
    uInside: { value: new Color(PAPER.inside) },
    uEdge: { value: new Color(PAPER.tornEdge) },
  }
  const material = new MeshStandardMaterial({
    map: map ?? null,
    vertexColors,
    roughness: 0.88,
    metalness: 0,
    side: DoubleSide,
  })
  const hasTear = tearCenter !== undefined
  if (hasTear) material.defines = { BTC_TEAR: '' }
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = injectShader(
      injectShader(shader.vertexShader, '#include <common>', 'varying vec2 vPaperUv;'),
      '#include <uv_vertex>',
      'vPaperUv = uv;',
    )
    shader.fragmentShader = injectShader(
      injectShader(shader.fragmentShader, '#include <common>', PAPER_FRAGMENT_HEAD),
      '#include <color_fragment>',
      PAPER_FRAGMENT_BODY,
    )
  }
  material.customProgramCacheKey = () => (hasTear ? 'btc-paper-tear' : 'btc-paper')
  return { material, uniforms }
}

export interface FringeUniforms {
  readonly uTime: { value: number }
  /** Ráfaga tras un golpe (0..1.5). */
  readonly uGust: { value: number }
  /** 0 con movimiento reducido. */
  readonly uFlutter: { value: number }
}

const FLUTTER_HEAD = /* glsl */ `
uniform float uTime;
uniform float uGust;
uniform float uFlutter;`

/** La tira mide 1 de alto (y de 0 a −1): el extremo libre aletea, el pegado no se mueve. */
const FLUTTER_BODY = /* glsl */ `
float btcFree = 1.0 - uv.y;
#ifdef USE_INSTANCING
  float btcPhase = dot(instanceMatrix[3].xyz, vec3(17.13, 31.71, 11.97));
#else
  float btcPhase = 0.0;
#endif
float btcWave = sin(uTime * (5.0 + 4.0 * uGust) + btcPhase) + 0.5 * sin(uTime * 11.3 + btcPhase * 1.7);
transformed.z += btcWave * (0.12 + 0.45 * uGust) * uFlutter * btcFree * btcFree;`

export const createFringeMaterial = (map: Texture) => {
  const uniforms: FringeUniforms = {
    uTime: { value: 0 },
    uGust: { value: 0 },
    uFlutter: { value: 1 },
  }
  const material = new MeshStandardMaterial({
    map,
    alphaTest: 0.5,
    side: DoubleSide,
    roughness: 0.85,
    metalness: 0,
  })
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = injectShader(
      injectShader(shader.vertexShader, '#include <common>', FLUTTER_HEAD),
      '#include <begin_vertex>',
      FLUTTER_BODY,
    )
  }
  material.customProgramCacheKey = () => 'btc-fringe'
  return { material, uniforms }
}

/** Caramelos con algo de brillo de papel metalizado. */
export const createCandyMaterial = () =>
  new MeshStandardMaterial({ roughness: 0.35, metalness: 0.2 })

export const createConfettiMaterial = () =>
  new MeshStandardMaterial({ roughness: 0.8, metalness: 0, side: DoubleSide })

/** Halo aditivo del destello (no le afecta la luz ni el tone mapping). */
export const createGlowMaterial = (map: Texture) =>
  new MeshBasicMaterial({
    map,
    color: LIGHT.flash,
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  })
