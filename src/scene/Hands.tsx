import { createPortal, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { player } from '../game/player.ts'
import { useGame } from '../game/store.ts'

const glove = new THREE.MeshStandardMaterial({ color: '#f6eedc', roughness: 0.6, emissive: '#f6eedc', emissiveIntensity: 0.25, depthTest: false })
const sleeve = new THREE.MeshStandardMaterial({ color: '#16171c', roughness: 0.7, depthTest: false })
const cuff = new THREE.MeshStandardMaterial({ color: '#39c2d7', roughness: 0.5, emissive: '#39c2d7', emissiveIntensity: 0.4, depthTest: false })

function Hand({ side, hand }: { side: 1 | -1; hand: React.RefObject<THREE.Group | null> }) {
  return (
    <group ref={hand} position={[side * 0.27, -0.27, -0.55]} rotation={[0.25, side * -0.18, side * 0.1]}>
      <mesh material={glove} scale={[1, 0.9, 1.25]} renderOrder={999}><sphereGeometry args={[0.075, 20, 16]} /></mesh>
      <mesh material={glove} position={[side * -0.07, 0.015, 0.02]} renderOrder={999}><sphereGeometry args={[0.032, 12, 10]} /></mesh>
      {[-0.04, -0.013, 0.013, 0.04].map((x) => (
        <mesh key={x} material={glove} position={[x, 0.02, -0.07]} renderOrder={999}><sphereGeometry args={[0.024, 10, 8]} /></mesh>
      ))}
      <mesh material={cuff} position={[0, -0.03, 0.1]} rotation={[Math.PI / 2, 0, 0]} renderOrder={999}><cylinderGeometry args={[0.052, 0.052, 0.05, 14]} /></mesh>
      <mesh material={sleeve} position={[side * 0.03, -0.1, 0.34]} rotation={[1.2, 0, side * 0.12]} renderOrder={999}><cylinderGeometry args={[0.032, 0.032, 0.5, 10]} /></mesh>
    </group>
  )
}

/** First-person gloved hands, parented to the camera; they sway while walking. */
export function Hands() {
  const { camera, scene } = useThree()
  const root = useRef<THREE.Group>(null)
  const left = useRef<THREE.Group>(null)
  const right = useRef<THREE.Group>(null)
  const sway = useRef(0)

  useEffect(() => {
    scene.add(camera)
    return () => { scene.remove(camera) }
  }, [camera, scene])

  useFrame((_, dt) => {
    const show = useGame.getState().phase !== 'ejecting'
    if (root.current) root.current.visible = show
    sway.current += ((player.speed > 0 ? 1 : 0) - sway.current) * Math.min(1, dt * 8)
    const b = player.bob, k = sway.current
    if (left.current && right.current) {
      left.current.position.set(-0.27 + Math.cos(b * 0.5) * 0.012 * k, -0.27 + Math.abs(Math.sin(b)) * 0.03 * k, -0.55 + Math.sin(b) * 0.05 * k)
      right.current.position.set(0.27 + Math.cos(b * 0.5) * 0.012 * k, -0.27 + Math.abs(Math.sin(b)) * 0.03 * k, -0.55 - Math.sin(b) * 0.05 * k)
      const idle = Math.sin(performance.now() / 900) * 0.006 * (1 - k)
      left.current.position.y += idle
      right.current.position.y -= idle
    }
  })

  return createPortal(
    <group ref={root}>
      <Hand side={-1} hand={left} />
      <Hand side={1} hand={right} />
    </group>,
    camera,
  )
}
