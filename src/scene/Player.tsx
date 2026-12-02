import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { DOOR_ORDER, cellCenter, doorCells, endCell, resolveCollision, tile, worldToCell } from '../game/layout.ts'
import { player } from '../game/player.ts'
import { footstep } from '../game/audio.ts'
import { useGame } from '../game/store.ts'

export const joystick = { x: 0, y: 0 }

export function Player() {
  const { camera, gl } = useThree()
  const keys = useRef<Record<string, boolean>>({})
  const bob = useRef(0)
  const lastStep = useRef(0)

  useEffect(() => {
    camera.rotation.order = 'YXZ'
    const down = (e: KeyboardEvent) => { keys.current[e.code] = true }
    const up = (e: KeyboardEvent) => { keys.current[e.code] = false }
    const move = (e: MouseEvent) => {
      if (document.pointerLockElement !== gl.domElement) return
      player.yaw -= e.movementX * 0.0022
      player.pitch = Math.max(-1.2, Math.min(1.2, player.pitch - e.movementY * 0.0022))
    }
    const click = () => {
      if (useGame.getState().phase === 'exploring' && document.pointerLockElement !== gl.domElement) gl.domElement.requestPointerLock?.()
    }
    const lockOnKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' && useGame.getState().phase === 'exploring') gl.domElement.requestPointerLock?.()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('keydown', lockOnKey)
    document.addEventListener('mousemove', move)
    gl.domElement.addEventListener('click', click)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('keydown', lockOnKey)
      document.removeEventListener('mousemove', move)
      gl.domElement.removeEventListener('click', click)
    }
  }, [camera, gl])

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const s = useGame.getState()
    const k = keys.current
    if (s.phase === 'exploring') {
      const turn = (k.ArrowLeft || k.KeyQ ? 1 : 0) - (k.ArrowRight || k.KeyE ? 1 : 0)
      player.yaw += turn * 1.9 * dt
      const fwd = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) + joystick.y
      const strafe = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0) + joystick.x
      const len = Math.hypot(fwd, strafe)
      if (len <= 0.01) player.speed = 0
      if (len > 0.01) {
        const speed = (k.ShiftLeft ? 6.2 : 4.2) * Math.min(1, len)
        const nx = fwd / len, ns = strafe / len
        const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw)
        const dx = (-sin * nx + cos * ns) * speed * dt
        const dz = (-cos * nx - sin * ns) * speed * dt
        const [x, z] = resolveCollision(player.x + dx, player.z + dz, 0.42, s.openDoors)
        player.x = x
        player.z = z
        bob.current += dt * speed * 2.1
        player.speed = speed
        const step = Math.floor(bob.current / Math.PI)
        if (step !== lastStep.current) { lastStep.current = step; footstep(speed > 5) }
      }
      const [pc, pr] = worldToCell(player.x, player.z)
      if (tile(pc, pr) === 'T') s.trap(`${pc},${pr}`)
      // door / finish triggers
      if (s.doorIdx < DOOR_ORDER.length) {
        const [c, r] = doorCells[DOOR_ORDER[s.doorIdx]]
        const [dx, dz] = cellCenter(c, r)
        if (Math.hypot(player.x - dx, player.z - dz) < 3.3) s.openQuestion()
      } else {
        const [ex, ez] = cellCenter(endCell[0], endCell[1])
        if (Math.hypot(player.x - ex, player.z - ez) < 2.2) s.win()
      }
    }
    player.bob = bob.current
    if (s.phase !== 'exploring') player.speed = 0
    if (s.phase !== 'ejecting') {
      camera.position.set(player.x, 1.65 + Math.sin(bob.current) * 0.035, player.z)
      camera.rotation.set(player.pitch, player.yaw, 0)
    }
  })
  return null
}
