import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { PIECES } from '../model/layout'
import {
  type ActorOptions,
  advanceActor,
  breakActor,
  createActor,
  receiveHits,
  repairActor,
} from '../motion/actor'
import { damageLook } from '../motion/damageLook'
import type { QualityTier } from '../motion/quality'
import { pieceOffset } from '../motion/rig'
import {
  applyDamage,
  createFrameScratch,
  emptySceneObjects,
  paintInstances,
  renderFrame,
  type SceneObjects,
} from './frame'
import { createPinataResources } from './resources'
import { BurstModel, PiecesModel } from './SceneModel'

export interface PinataSceneProps {
  damage: number
  hitSignal: number
  broken: boolean
  tier: QualityTier
  isReducedMotion: boolean
}

/** Recursos de three creados una vez por piñata y liberados al desmontarla. */
const usePinataResources = () => {
  const [resources] = useState(createPinataResources)
  useEffect(() => resources.dispose, [resources])
  return resources
}

/**
 * Estado puro de la piñata (`actor`) alimentado por los props: golpes y rotura. Montada ya rota
 * (reanudación), empieza directamente en reposo, sin explosión.
 */
const usePinataActor = (hitSignal: number, broken: boolean, options: ActorOptions) => {
  const [initialActor] = useState(() => createActor({ hits: hitSignal, isBroken: broken }))
  const actorRef = useRef(initialActor)

  useEffect(() => {
    actorRef.current = receiveHits(actorRef.current, hitSignal, options)
  }, [hitSignal, options])

  useEffect(() => {
    const current = actorRef.current
    if (broken) actorRef.current = breakActor(current, options)
    else if (current.phase !== 'hanging') actorRef.current = repairActor(current)
  }, [broken, options])

  return actorRef
}

const useActorOptions = (isReducedMotion: boolean, { candies, confetti }: QualityTier) =>
  useMemo<ActorOptions>(
    () => ({ isReducedMotion, burstCounts: { candies, confetti } }),
    [isReducedMotion, candies, confetti],
  )

/**
 * La piñata animada: el `actor` avanza en cada frame y `renderFrame` lo vuelca en three sin pasar
 * por React. El daño se aplica solo cuando cambia.
 */
export const PinataScene = ({
  damage,
  hitSignal,
  broken,
  tier,
  isReducedMotion,
}: PinataSceneProps) => {
  const resources = usePinataResources()
  const objectsRef = useRef<SceneObjects>(emptySceneObjects())
  const [scratch] = useState(createFrameScratch)
  const options = useActorOptions(isReducedMotion, tier)
  const actorRef = usePinataActor(hitSignal, broken, options)
  const look = useMemo(() => damageLook(damage), [damage])
  const offsets = useMemo(() => PIECES.map((piece) => pieceOffset(piece, look)), [look])

  useLayoutEffect(() => {
    paintInstances(objectsRef.current, resources, scratch)
  }, [resources, scratch])

  useLayoutEffect(() => {
    applyDamage(objectsRef.current, resources, look, tier.fringeRatio, scratch)
  }, [resources, look, tier.fringeRatio, scratch])

  useFrame((state, delta) => {
    actorRef.current = advanceActor(actorRef.current, delta, options)
    const input = { actor: actorRef.current, offsets, tier, isReducedMotion }
    renderFrame(objectsRef.current, resources, state.camera, input, scratch)
  })

  return (
    <>
      <PiecesModel resources={resources} objectsRef={objectsRef} />
      <BurstModel resources={resources} objectsRef={objectsRef} />
    </>
  )
}
