import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { CELL, COLS, DOOR_ORDER, ROWS, WALL_H, cellCenter, doorCells, floorCells, isWindow, props, tile, wallCells, zoneOf, type Prop } from '../game/layout.ts'
import { useGame } from '../game/store.ts'
import { assets, numberTexture, logoTexture } from './assets.ts'

const A = () => assets()
const NB: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const hasFloorNeighbor = (c: number, r: number) => NB.some(([dc, dr]) => tile(c + dc, r + dr) !== '#')
const neighborZone = (c: number, r: number) => {
  for (const [dc, dr] of NB) { const z = zoneOf(c + dc, r + dr); if (z !== '#' && z !== '.') return z }
  return '.'
}

function wallMat(c: number, r: number) {
  const a = A()
  switch (neighborZone(c, r)) {
    case 'g': return a.violetWall
    case 'k': return a.cream
    case 'm': return a.wallWood
    case 'o': return (c + r) % 3 === 0 ? a.wallNavy : a.wallLight
    case 'f': return a.wallNavy
    case 'r': return a.concrete
    default: return a.wallConcrete
  }
}

function floorMat(z: string) {
  const a = A()
  if (z === 'T') return a.trapPlate
  if (z === 'r' || z === 'f') return a.blueCarpet
  if (z === 'g') return a.taupe
  if (z === 'k' || z === '.') return a.concrete
  return a.greyCarpet
}

function Floors() {
  return (
    <>
      {floorCells.map(([c, r, z]) => {
        const [x, zz] = cellCenter(c, r)
        return (
          <mesh key={`${c},${r}`} position={[x, 0, zz]} rotation={[-Math.PI / 2, 0, 0]} material={floorMat(z)}>
            <planeGeometry args={[CELL, CELL]} />
          </mesh>
        )
      })}
      <mesh position={[56, 0.012, 12.5]} rotation={[-Math.PI / 2, 0, 0]} material={A().purpleRug}><planeGeometry args={[11, 5.6]} /></mesh>
      <mesh position={[98, 0.012, 64]} rotation={[-Math.PI / 2, 0, 0]} material={A().blueCarpet}><planeGeometry args={[30, 12]} /></mesh>
      <mesh position={[26, 0.012, 60.5]} rotation={[-Math.PI / 2, 0, 0]} material={A().blueCarpet}><planeGeometry args={[40, 14]} /></mesh>
    </>
  )
}

function Walls() {
  const a = A()
  const broken = useGame((s) => s.brokenWindow)
  return (
    <>
      {wallCells.map(([c, r]) => {
        if (!hasFloorNeighbor(c, r)) return null
        const [x, z] = cellCenter(c, r)
        if (isWindow(c, r)) {
          if (broken === `${c},${r}`) return null
          const alongX = r === 0 || r === ROWS - 1
          return (
            <group key={`${c},${r}`} position={[x, WALL_H / 2, z]} rotation={[0, alongX ? 0 : Math.PI / 2, 0]}>
              <mesh material={a.glass} scale={[CELL, WALL_H, 0.06]} geometry={a.boxGeo} />
              <mesh material={a.frame} position={[0, -WALL_H / 2 + 0.06, 0]} scale={[CELL, 0.12, 0.25]} geometry={a.boxGeo} />
              <mesh material={a.frame} position={[0, WALL_H / 2 - 0.06, 0]} scale={[CELL, 0.12, 0.25]} geometry={a.boxGeo} />
              <mesh material={a.frame} scale={[0.08, WALL_H, 0.2]} geometry={a.boxGeo} />
            </group>
          )
        }
        return <mesh key={`${c},${r}`} position={[x, WALL_H / 2, z]} scale={[CELL, WALL_H, CELL]} material={wallMat(c, r)} geometry={a.boxGeo} />
      })}
    </>
  )
}

type Strip = { x: number; y: number; z: number; sx: number; sy: number; sz: number }

function Ceiling() {
  const a = A()
  const ref = useRef<THREE.InstancedMesh>(null)
  const refViolet = useRef<THREE.InstancedMesh>(null)
  const { white, violet, rings, baffles } = useMemo(() => {
    const white: Strip[] = []
    const violet: Strip[] = []
    const rings: [number, number][] = []
    const baffles: [number, number][] = []
    floorCells.forEach(([c, r, z]) => {
      const [x, zz] = cellCenter(c, r)
      const y = WALL_H - 0.04
      if (z === 'r' || z === 'f' || z === '.' || z === 'T') {
        white.push({ x, y, z: zz - 1.2, sx: 4, sy: 0.05, sz: 0.1 }, { x, y, z: zz + 1.2, sx: 4, sy: 0.05, sz: 0.1 })
        white.push({ x: x - 1.2, y, z: zz, sx: 0.1, sy: 0.05, sz: 4 }, { x: x + 1.2, y, z: zz, sx: 0.1, sy: 0.05, sz: 4 })
      } else if (z === 'o') {
        white.push({ x, y: WALL_H - 0.5, z: zz - 1, sx: 3.4, sy: 0.07, sz: 0.07 }, { x, y: WALL_H - 0.5, z: zz + 1, sx: 3.4, sy: 0.07, sz: 0.07 })
      } else if (z === 'g') {
        if (tile(c, r - 1) === '#') violet.push({ x, y: WALL_H - 0.12, z: zz - 1.85, sx: 4, sy: 0.1, sz: 0.2 })
        if (tile(c, r + 1) === '#') violet.push({ x, y: WALL_H - 0.12, z: zz + 1.85, sx: 4, sy: 0.1, sz: 0.2 })
        if (tile(c - 1, r) === '#') violet.push({ x: x - 1.85, y: WALL_H - 0.12, z: zz, sx: 0.2, sy: 0.1, sz: 4 })
        if (tile(c + 1, r) === '#') violet.push({ x: x + 1.85, y: WALL_H - 0.12, z: zz, sx: 0.2, sy: 0.1, sz: 4 })
      } else if (z === 'k') {
        if ((c + r) % 2 === 0) rings.push([x, zz])
      } else if (z === 'm') {
        if (c % 2 === 0) baffles.push([x, zz])
      }
    })
    return { white, violet, rings, baffles }
  }, [])
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    const fill = (mesh: THREE.InstancedMesh | null, list: Strip[]) => {
      if (!mesh) return
      list.forEach((s, i) => {
        m.compose(new THREE.Vector3(s.x, s.y, s.z), new THREE.Quaternion(), new THREE.Vector3(s.sx, s.sy, s.sz))
        mesh.setMatrixAt(i, m)
      })
      mesh.instanceMatrix.needsUpdate = true
    }
    fill(ref.current, white)
    fill(refViolet.current, violet)
  }, [white, violet])
  return (
    <>
      <mesh position={[(COLS * CELL) / 2, WALL_H, (ROWS * CELL) / 2]} rotation={[Math.PI / 2, 0, 0]} material={a.ceiling}>
        <planeGeometry args={[COLS * CELL, ROWS * CELL]} />
      </mesh>
      {floorCells.map(([c, r, z]) => {
        if (z !== 'g' && z !== 'o' && z !== 'k' && z !== 'm') return null
        const [x, zz] = cellCenter(c, r)
        return (
          <mesh key={`ce${c},${r}`} position={[x, WALL_H - 0.01, zz]} rotation={[Math.PI / 2, 0, 0]} material={z === 'g' ? a.ceilViolet : a.ceilGrey}>
            <planeGeometry args={[CELL, CELL]} />
          </mesh>
        )
      })}
      <instancedMesh ref={ref} args={[a.boxGeo, a.led, white.length]} frustumCulled={false} />
      <instancedMesh ref={refViolet} args={[a.boxGeo, a.violetLed, violet.length]} frustumCulled={false} />
      {rings.map(([x, z], i) => (
        <mesh key={`ring${i}`} position={[x, WALL_H - 0.5 - (i % 3) * 0.15, z]} rotation={[Math.PI / 2, 0, 0]} material={a.led}>
          <torusGeometry args={[0.55 + (i % 3) * 0.12, 0.025, 8, 40]} />
        </mesh>
      ))}
      {baffles.flatMap(([x, z], i) => [-1.4, -0.7, 0, 0.7, 1.4].map((o, j) => (
        <mesh key={`bf${i}-${j}`} position={[x, WALL_H - 0.35, z + o]} scale={[3.6, 0.5, 0.12]} material={j % 2 ? a.baffle : a.ceilGrey} geometry={a.boxGeo} />
      )))}
      {[0, 1, 2, 3, 4, 5].flatMap((i) => [0, 1].map((j) => (
        <mesh key={`dm${i}-${j}`} position={[8 + i * 2.1, WALL_H - 0.05, 6 + j * 3.2 + (i % 2) * 0.5]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.62, 28]} />
          <meshStandardMaterial color="#b8d0ff" metalness={1} roughness={0.06} />
        </mesh>
      )))}
      <mesh position={[98, WALL_H - 0.25, 60]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.07, 44, 8]} /><meshStandardMaterial color="#b3262f" /></mesh>
      <mesh position={[26, WALL_H - 0.25, 62]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.07, 50, 8]} /><meshStandardMaterial color="#b3262f" /></mesh>
    </>
  )
}

function Lights() {
  const spots: [number, number, string][] = [
    [14, 8, '#fff6ea'], [44, 34, '#9a96ff'], [34, 30, '#9a96ff'], [52, 12, '#fff2dc'], [70, 12, '#fff2dc'],
    [94, 36, '#fff6ea'], [100, 64, '#f2f6ff'], [82, 64, '#f2f6ff'], [30, 60, '#f2f6ff'], [14, 62, '#f2f6ff'],
    [8, 24, '#8ec8ff'], [36, 66, '#f2f6ff'],
  ]
  return (
    <>
      <ambientLight intensity={0.85} />
      <hemisphereLight args={['#dbe7ff', '#6c6f78', 0.8]} />
      {spots.map(([x, z, col]) => (
        <pointLight key={`${x},${z}`} position={[x, 3, z]} intensity={26} distance={24} decay={1.6} color={col} />
      ))}
    </>
  )
}

function Door({ id }: { id: string }) {
  const a = A()
  const [c, r] = doorCells[id]
  const [x, z] = cellCenter(c, r)
  const g = useRef<THREE.Group>(null)
  const light = useRef<THREE.Mesh>(null)
  const open = useRef(0)
  const numTex = useMemo(() => numberTexture(id), [id])
  useFrame((_, dt) => {
    const s = useGame.getState()
    const isOpen = s.openDoors.includes(id) || s.phase === 'ejecting'
    open.current += ((isOpen ? 1 : 0) - open.current) * Math.min(1, dt * 4)
    if (g.current) g.current.position.y = open.current * (WALL_H - 0.2)
    const active = DOOR_ORDER[s.doorIdx] === id
    if (light.current) (light.current.material as THREE.MeshBasicMaterial).color.set(isOpen ? '#27d46a' : active ? '#ffb020' : '#39c2d7')
  })
  return (
    <group position={[x, 0, z]} rotation={[0, tile(c + 1, r) === '#' ? Math.PI / 2 : 0, 0]}>
      <group ref={g}>
        <mesh position={[0, 1.55, 0]} scale={[0.1, 3.1, CELL - 0.1]} material={a.glass} geometry={a.boxGeo} />
        <mesh position={[0, 1.55, 0]} scale={[0.14, 3.1, 0.12]} material={a.frame} geometry={a.boxGeo} />
        <mesh position={[0, 0.05, 0]} scale={[0.16, 0.1, CELL]} material={a.frame} geometry={a.boxGeo} />
      </group>
      <mesh position={[0, 3.28, 0]} scale={[0.25, 0.14, CELL - 0.2]} material={a.frame} geometry={a.boxGeo} />
      <mesh ref={light} position={[-0.14, 3.28, 0]} scale={[0.04, 0.08, CELL - 0.6]}>
        <boxGeometry />
        <meshBasicMaterial color="#39c2d7" toneMapped={false} />
      </mesh>
      <mesh position={[-0.2, 2.95, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.9, 0.45]} />
        <meshBasicMaterial map={numTex} toneMapped={false} />
      </mesh>
    </group>
  )
}

function Box({ p, s, m }: { p: [number, number, number]; s: [number, number, number]; m: THREE.Material }) {
  return <mesh position={p} scale={s} material={m} geometry={A().boxGeo} />
}

const SHIRTS = ['#2d5bd6', '#e8d84a', '#d6456b', '#2f8f4e', '#8a5bd6', '#f08a2c', '#39c2d7']
const SKINS = ['#f1c9a5', '#d9a77c', '#a8704a', '#7a4b2e']

function Person({ x, z, i }: { x: number; z: number; i: number }) {
  const head = useRef<THREE.Mesh>(null)
  const arm = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (head.current) head.current.position.y = 1.32 + Math.sin(t * 2 + i) * 0.015
    if (arm.current) arm.current.rotation.x = Math.sin(t * 9 + i * 2) * 0.08
  })
  return (
    <group position={[x, 0, z]} rotation={[0, Math.PI, 0]}>
      <mesh position={[0, 0.5, 0]}><boxGeometry args={[0.4, 0.08, 0.4]} /><meshStandardMaterial color="#202126" /></mesh>
      <mesh position={[0, 0.88, 0]}><boxGeometry args={[0.42, 0.55, 0.26]} /><meshStandardMaterial color={SHIRTS[i % SHIRTS.length]} /></mesh>
      <mesh ref={head} position={[0, 1.32, 0]}><sphereGeometry args={[0.16, 16, 12]} /><meshStandardMaterial color={SKINS[i % SKINS.length]} /></mesh>
      <mesh position={[0, 0.5, 0.24]}><boxGeometry args={[0.36, 0.14, 0.4]} /><meshStandardMaterial color="#33384a" /></mesh>
      <mesh ref={arm} position={[0.22, 0.9, 0.2]}><boxGeometry args={[0.1, 0.1, 0.45]} /><meshStandardMaterial color={SHIRTS[i % SHIRTS.length]} /></mesh>
    </group>
  )
}

function Chair({ x, z, ry = 0, m }: { x: number; z: number; ry?: number; m?: THREE.Material }) {
  const a = A()
  return (
    <group position={[x, 0, z]} rotation={[0, ry, 0]}>
      <mesh position={[0, 0.45, 0]} material={m ?? a.white}><cylinderGeometry args={[0.24, 0.2, 0.1, 16]} /></mesh>
      <mesh position={[0, 0.75, -0.22]} material={m ?? a.white} scale={[0.5, 0.5, 0.08]} geometry={a.boxGeo} />
      <mesh position={[0, 0.22, 0]} material={a.black}><cylinderGeometry args={[0.04, 0.04, 0.44, 8]} /></mesh>
    </group>
  )
}

function Furniture({ p }: { p: Prop }) {
  const a = A()
  const { x, z } = p
  switch (p.k) {
    case 'recdesk':
      return (
        <group>
          <Box p={[x, 0.55, z]} s={[4.2, 1.1, 1.1]} m={a.white} />
          <mesh position={[x, 0.65, z + 0.56]}><planeGeometry args={[1.7, 0.53]} /><primitive object={a.logoWhite} attach="material" /></mesh>
          <Box p={[x, 0.2, z]} s={[3.6, 0.4, 1.3]} m={a.blue} />
        </group>
      )
    case 'sofa':
      return (
        <group>
          <Box p={[x, 0.35, z]} s={[2.2, 0.7, 1.2]} m={a.blue} />
          <Box p={[x, 0.85, z - 0.45]} s={[2.2, 0.6, 0.35]} m={a.blue} />
        </group>
      )
    case 'pouf':
      return <mesh position={[x, 0.22, z]} material={(p.i ?? 0) % 2 === 0 ? a.white : a.concrete}><cylinderGeometry args={[0.38, 0.38, 0.44, 24]} /></mesh>
    case 'palm':
      return (
        <group position={[x, 0, z]}>
          <mesh position={[0, 0.3, 0]} material={a.pot}><cylinderGeometry args={[0.38, 0.22, 0.6, 12]} /></mesh>
          <mesh position={[0, 1.2, 0]} material={a.leaf}><cylinderGeometry args={[0.04, 0.05, 1.3, 6]} /></mesh>
          <mesh position={[0, 2.1, 0]} material={a.leaf} scale={[1.3, 1.1, 1.3]}><sphereGeometry args={[0.6, 12, 10]} /></mesh>
        </group>
      )
    case 'plant':
      return (
        <group position={[x, 0, z]}>
          <mesh position={[0, 0.3, 0]} material={a.pot}><cylinderGeometry args={[0.3, 0.24, 0.6, 16]} /></mesh>
          <mesh position={[0, 1.2, 0]} material={a.leaf} scale={[1, 1.5, 1]}><sphereGeometry args={[0.5, 16, 12]} /></mesh>
        </group>
      )
    case 'bean':
      return <mesh position={[x, 0.38, z]} scale={[1, 0.62, 1]} material={a.beanBag}><sphereGeometry args={[0.8, 20, 14]} /></mesh>
    case 'tv':
      return (
        <group>
          <Box p={[x, 1.7, z]} s={[3.2, 1.7, 0.08]} m={a.black} />
          <Box p={[x, 0.9, z]} s={[3.6, 0.1, 0.5]} m={a.violetWall} />
          <Box p={[x - 0.7, 1.0, z]} s={[0.35, 0.08, 0.2]} m={a.white} />
        </group>
      )
    case 'table':
      return (
        <group>
          <Box p={[x, 0.74, z]} s={[p.hx * 2, 0.07, p.hz * 2]} m={z < 20 ? a.black : a.white} />
          <mesh position={[x - p.hx * 0.5, 0.37, z]} material={a.white}><cylinderGeometry args={[0.3, 0.45, 0.74, 16]} /></mesh>
          <mesh position={[x + p.hx * 0.5, 0.37, z]} material={a.white}><cylinderGeometry args={[0.3, 0.45, 0.74, 16]} /></mesh>
          {[-0.75, -0.25, 0.25, 0.75].flatMap((f, j) => [-1, 1].map((side) => (
            <Chair key={`${j}${side}`} x={x + f * (p.hx - 0.4)} z={z + side * (p.hz + 0.55)} ry={side > 0 ? Math.PI : 0} m={z < 20 ? a.cream : a.white} />
          )))}
        </group>
      )
    case 'bar':
      return (
        <group>
          <Box p={[x, 0.55, z]} s={[p.hx * 2, 1.1, 1.0]} m={a.wallWood} />
          <Box p={[x, 1.12, z]} s={[p.hx * 2 + 0.1, 0.06, 1.1]} m={a.wallWood} />
          {[-2.4, -1.2, 0, 1.2, 2.4].map((o) => (
            <group key={o} position={[x + o, 0, z + 0.95]}>
              <mesh position={[0, 0.7, 0]} material={a.wallWood}><cylinderGeometry args={[0.18, 0.18, 0.05, 12]} /></mesh>
              <mesh position={[0, 0.35, 0]} material={a.steel}><cylinderGeometry args={[0.03, 0.03, 0.7, 6]} /></mesh>
            </group>
          ))}
        </group>
      )
    case 'armchair':
      return (
        <group position={[x, 0, z]}>
          <mesh position={[0, 0.4, 0]} material={a.pink} scale={[1, 0.8, 1]}><sphereGeometry args={[0.55, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6]} /></mesh>
          <Box p={[0, 0.15, 0]} s={[0.08, 0.3, 0.08]} m={a.blue} />
        </group>
      )
    case 'pod':
      return (
        <group position={[x, 0, z]}>
          <Box p={[0, 1.4, 0]} s={[2.6, 2.8, 2]} m={a.wallWood} />
          <mesh position={[0, 1.2, z > 40 ? -1.01 : 1.01]} rotation={[0, z > 40 ? Math.PI : 0, 0]} material={a.glass}><planeGeometry args={[2.1, 2.2]} /></mesh>
          <Box p={[0, 2.9, 0]} s={[2.7, 0.08, 2.1]} m={a.black} />
        </group>
      )
    case 'desk':
      return (
        <group position={[x, 0, z]}>
          <Box p={[0, 0.74, 0]} s={[1.9, 0.05, 1.0]} m={a.wallWood} />
          <Box p={[-0.9, 0.37, 0]} s={[0.05, 0.74, 0.9]} m={a.black} />
          <Box p={[0.9, 0.37, 0]} s={[0.05, 0.74, 0.9]} m={a.black} />
          <Box p={[0, 0.9, -0.5]} s={[1.9, 0.32, 0.04]} m={a.wallLight} />
          <Box p={[0, 1.04, -0.15]} s={[0.55, 0.32, 0.03]} m={a.black} />
          <mesh position={[0, 1.04, -0.13]}><planeGeometry args={[0.5, 0.27]} /><primitive object={a.screen} attach="material" /></mesh>
        </group>
      )
    default:
      return null
  }
}

function Props() {
  const a = A()
  return (
    <>
      {props.map((p, i) => <Furniture key={i} p={p} />)}
      {props.filter((p) => p.k === 'desk').map((p, i) => (i % 3 !== 2 ? <Person key={`pe${i}`} x={p.x} z={p.z + 0.78} i={i} /> : null))}

      {/* Gaming room: neon X / square / triangle discs, curtains */}
      {[0, 1, 2].map((i) => (
        <mesh key={`neon${i}`} position={[26 + i * 8, 1.9 - (i === 1 ? 0.5 : 0), 43.96]} rotation={[0, Math.PI, 0]} material={a.neonGlyphs[i]}>
          <circleGeometry args={[1.5, 32]} />
        </mesh>
      ))}
      {[22, 50].map((x) => <Box key={`cur${x}`} p={[x, 1.7, 24.4]} s={[1.6, 3.2, 0.3]} m={a.violetWall} />)}

      {/* Kitchen: brushed steel cabinets and iridescent splashback */}
      <Box p={[68, 0.55, 4.5]} s={[10, 1.1, 1]} m={a.steel} />
      <mesh position={[68, 1.85, 3.02]}><planeGeometry args={[10, 1.4]} /><primitive object={a.iridescent} attach="material" /></mesh>

      {/* Meeting room: whiteboard + TV wall */}
      <Box p={[110.5, 1.6, 36]} s={[0.1, 1.6, 6]} m={a.white} />
      <Box p={[77.5, 1.7, 40]} s={[0.1, 1.2, 2.4]} m={a.black} />

      {/* Reception: column + gradient wall */}
      <Box p={[8, 1.7, 14.5]} s={[1.1, 3.4, 1.1]} m={a.wallConcrete} />
      <mesh position={[16, 1.7, 11.96]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[9, 3.2]} />
        <meshBasicMaterial map={logoTexture('#8a7ad8')} toneMapped={false} />
      </mesh>

      {/* Mascot posters: over reception, and in the finish lounge */}
      <mesh position={[14, 2.2, 3.03]} material={a.mascotLogo}><planeGeometry args={[2.4, 2.5]} /></mesh>
      <mesh position={[10, 1.9, 27.98]} rotation={[0, Math.PI, 0]} material={a.mascotLogo}><planeGeometry args={[4, 4.15]} /></mesh>
    </>
  )
}

function Skyline() {
  const a = A()
  const blocks = useMemo(() => {
    let seed = 7
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const out: { p: [number, number, number]; s: [number, number, number] }[] = []
    for (let i = 0; i < 80; i++) {
      const ang = rnd() * Math.PI * 2
      const dist = 60 + rnd() * 150
      const cx = (COLS * CELL) / 2 + Math.cos(ang) * (dist + 60)
      const cz = (ROWS * CELL) / 2 + Math.sin(ang) * dist
      const h = 20 + rnd() * 70
      const top = dist > 120 ? 10 + rnd() * 50 : -6 - rnd() * 14
      out.push({ p: [cx, top - h / 2, cz], s: [6 + rnd() * 12, h, 6 + rnd() * 12] })
    }
    return out
  }, [])
  return (
    <>
      <mesh>
        <sphereGeometry args={[550, 24, 16]} />
        <meshBasicMaterial map={a.sky} side={THREE.BackSide} fog={false} toneMapped={false} />
      </mesh>
      <mesh position={[(COLS * CELL) / 2, -36, (ROWS * CELL) / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1200, 1200]} />
        <meshStandardMaterial color="#59606b" />
      </mesh>
      {blocks.map((b, i) => (
        <mesh key={i} position={b.p} scale={b.s} geometry={a.boxGeo}>
          <meshStandardMaterial color={i % 3 === 0 ? '#8e99ab' : '#6d7787'} roughness={0.8} />
        </mesh>
      ))}
    </>
  )
}

function Shards() {
  const broken = useGame((s) => s.brokenWindow)
  const refs = useRef<(THREE.Mesh | null)[]>([])
  const data = useRef<{ v: THREE.Vector3 }[]>([])
  const info = useMemo(() => {
    if (!broken) return null
    const [c, r] = broken.split(',').map(Number)
    const [x, z] = cellCenter(c, r)
    const border = r === 0 ? [0, -1] : r === ROWS - 1 ? [0, 1] : c === 0 ? [-1, 0] : [1, 0]
    data.current = Array.from({ length: 26 }, () => ({
      v: new THREE.Vector3(border[0] * (3 + Math.random() * 6) + (Math.random() - 0.5) * 3, Math.random() * 4, border[1] * (3 + Math.random() * 6) + (Math.random() - 0.5) * 3),
    }))
    return { x, z, alongX: r === 0 || r === ROWS - 1, pos: data.current.map(() => [(Math.random() - 0.5) * 3.4, 0.3 + Math.random() * 2.8] as [number, number]) }
  }, [broken])
  useFrame((_, dt) => {
    if (!info) return
    data.current.forEach((d, i) => {
      const m = refs.current[i]
      if (!m) return
      d.v.y -= 16 * dt
      m.position.addScaledVector(d.v, dt)
      m.rotation.x += dt * 5
      m.rotation.z += dt * 4
    })
  })
  if (!info) return null
  return (
    <>
      {info.pos.map(([off, y], i) => (
        <mesh key={`${broken}-${i}`} ref={(el) => { refs.current[i] = el }} position={[info.x + (info.alongX ? off : 0), y, info.z + (info.alongX ? 0 : off)]} material={A().glass}>
          <boxGeometry args={[0.25, 0.25, 0.02]} />
        </mesh>
      ))}
    </>
  )
}

export function Office() {
  return (
    <>
      <Lights />
      <Skyline />
      <Floors />
      <Walls />
      <Ceiling />
      <Props />
      {DOOR_ORDER.map((id) => <Door key={id} id={id} />)}
      <Shards />
    </>
  )
}
