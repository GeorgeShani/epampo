import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { DOOR_ORDER, cellCenter, doorCells, endCell, resolveCollision, tile, worldToCell } from '../game/layout.ts'
import { player } from '../game/player.ts'
import { footstep } from '../game/audio.ts'
import { interactables, npcPos, WALKER_INTERACT_R } from '../game/interact.ts'
import { useGame } from '../game/store.ts'

export const joystick = { x: 0, y: 0 }

export function Player() {
  const { camera, gl } = useThree()
  const keys = useRef<Record<string, boolean>>({})
  const bob = useRef(0)
  const lastStep = useRef(0)
  const target = useRef<string | null>(null)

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
      if (e.code === 'KeyF' && target.current) useGame.getState().interact(target.current)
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
        const boost = performance.now() < s.boostUntil ? 1.4 : 1
        const speed = (k.ShiftLeft ? 6.2 : 4.2) * Math.min(1, len) * boost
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
      // nearest interactable in front of the player
      const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw)
      let best: string | null = null, bestLabel = '', bd = Infinity
      const consider = (id: string, x: number, z: number, r: number, label: string) => {
        const dx = x - player.x, dz = z - player.z
        const d = Math.hypot(dx, dz)
        if (d < r && d < bd && (dx * fx + dz * fz) / (d || 1) > 0.35) { best = id; bd = d; bestLabel = label }
      }
      for (const it of interactables) consider(it.id, it.x, it.z, it.r, it.label)
      npcPos.forEach((n, i) => consider(`n${i}`, n.x, n.z, WALKER_INTERACT_R, 'talk to your colleague'))
      target.current = best
      s.setHint(best ? `[F] ${bestLabel}` : '')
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
    if (s.phase === 'victory') {
      const k2 = Math.min(1, dt * 2.2)
      player.x += (10 - player.x) * k2
      player.z += (24.1 - player.z) * k2
      let dy = 0 - player.yaw
      dy = Math.atan2(Math.sin(dy), Math.cos(dy))
      player.yaw += dy * k2
      player.pitch += (-0.12 - player.pitch) * k2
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
