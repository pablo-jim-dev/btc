/**
 * Álgebra mínima e inmutable para la física (sin depender de three, así se prueba en Node
 * y no entra en el chunk principal).
 */
export type Vec3 = readonly [number, number, number]
/** x, y, z, w */
export type Quat = readonly [number, number, number, number]

export const ZERO: Vec3 = [0, 0, 0]
export const IDENTITY_QUAT: Quat = [0, 0, 0, 1]

export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const scale = (a: Vec3, factor: number): Vec3 => [
  a[0] * factor,
  a[1] * factor,
  a[2] * factor,
]
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const length = (a: Vec3): number => Math.hypot(a[0], a[1], a[2])

export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]

export const normalize = (a: Vec3): Vec3 => {
  const size = length(a)
  return size === 0 ? ZERO : scale(a, 1 / size)
}

export const angleBetween = (a: Vec3, b: Vec3): number =>
  Math.acos(Math.min(1, Math.max(-1, dot(normalize(a), normalize(b)))))

export const quatFromAxisAngle = (axis: Vec3, angle: number): Quat => {
  const [x, y, z] = normalize(axis)
  const half = Math.sin(angle / 2)
  return [x * half, y * half, z * half, Math.cos(angle / 2)]
}

export const quatMultiply = (a: Quat, b: Quat): Quat => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
]

export const quatNormalize = (q: Quat): Quat => {
  const size = Math.hypot(q[0], q[1], q[2], q[3])
  return size === 0 ? IDENTITY_QUAT : [q[0] / size, q[1] / size, q[2] / size, q[3] / size]
}

export const rotate = (q: Quat, v: Vec3): Vec3 => {
  const axis: Vec3 = [q[0], q[1], q[2]]
  const t = scale(cross(axis, v), 2)
  return add(add(v, scale(t, q[3])), cross(axis, t))
}

/** Avanza una orientación con velocidad angular `spin` (rad/s, ejes del mundo). */
export const quatIntegrate = (q: Quat, spin: Vec3, dt: number): Quat => {
  const delta = quatMultiply([spin[0], spin[1], spin[2], 0], q)
  const half = dt / 2
  return quatNormalize([
    q[0] + delta[0] * half,
    q[1] + delta[1] * half,
    q[2] + delta[2] * half,
    q[3] + delta[3] * half,
  ])
}
