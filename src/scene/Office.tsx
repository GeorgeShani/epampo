import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { CELL, COLS, DOOR_ORDER, ROWS, WALL_H, cellCenter, deskBoxes, doorCells, endCell, floorCells, isWindow, tile, wallCells } from '../game/layout.ts'
import { useGame } from '../game/store.ts'
import { assets, numberTexture } from './assets.ts'

const A = () => assets()
const hasFloorNeighbor = (c: number, r: number) =>
  [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => tile(c + dc, r + dr) !== '#')

function wallMat(r: number) {
  const a = A()
  if (r <= 2) return a.wallLight
  if (r <= 4) return a.wallNavy
  if (r <= 6) return a.wallWood
  return a.wallConcrete
}

function Floors() {
  const a = A()
  return (
    <>
      {floorCells.map(([c, r, t]) => {
        const [x, z] = cellCenter(c, r)
        const blue = t !== 'o'
        return (
          <mesh key={`${c},${r}`} position={[x, 0, z]} rotation={[-Math.PI / 2, 0, 0]} material={t === 'T' ? a.trapPlate : blue ? a.blueCarpet : a.greyCarpet}>
            <planeGeometry args={[CELL, CELL]} />
          </mesh>
        )
      })}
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
        return <mesh key={`${c},${r}`} position={[x, WALL_H / 2, z]} scale={[CELL, WALL_H, CELL]} material={wallMat(r)} geometry={a.boxGeo} />
      })}
    </>
  )
}

function Ceiling() {
  const a = A()
  const ref = useRef<THREE.InstancedMesh>(null)
  const strips = useMemo(() => {
    const out: [number, number][] = []
    floorCells.forEach(([c, r]) => {
      const [x, z] = cellCenter(c, r)
      out.push([x, z - 1.1], [x, z + 1.1])
    })
    return out
  }, [])
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    strips.forEach(([x, z], i) => {
      m.compose(new THREE.Vector3(x, WALL_H - 0.03, z), new THREE.Quaternion(), new THREE.Vector3(3.2, 0.04, 0.09))
      ref.current!.setMatrixAt(i, m)
    })
    ref.current!.instanceMatrix.needsUpdate = true
  }, [strips])
  return (
    <>
      <mesh position={[(COLS * CELL) / 2, WALL_H, (ROWS * CELL) / 2]} rotation={[Math.PI / 2, 0, 0]} material={a.ceiling}>
        <planeGeometry args={[COLS * CELL, ROWS * CELL]} />
      </mesh>
      <instancedMesh ref={ref} args={[a.boxGeo, a.led, strips.length]} frustumCulled={false} />
      {/* mirror-dome circles over reception */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} position={[6 + i * 2.2, WALL_H - 0.04, 8 + (i % 2 ? 0.9 : -0.9)]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.7, 32]} />
          <meshStandardMaterial color="#9fc2ff" metalness={1} roughness={0.08} />
        </mesh>
      ))}
    </>
  )
}

function Lights() {
  const spots: [number, number][] = [[12, 8], [44, 12], [32, 12], [80, 14], [88, 30], [100, 42], [64, 42], [24, 50], [10, 34], [14, 22]]
  return (
    <>
      <ambientLight intensity={0.9} />
      <hemisphereLight args={['#dbe7ff', '#6c6f78', 0.9]} />
      {spots.map(([x, z]) => (
        <pointLight key={`${x},${z}`} position={[x, 3, z]} intensity={22} distance={22} decay={1.6} color="#fff6ea" />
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

function Box({ p, s, m, ry = 0 }: { p: [number, number, number]; s: [number, number, number]; m: THREE.Material; ry?: number }) {
  return <mesh position={p} scale={s} rotation={[0, ry, 0]} material={m} geometry={A().boxGeo} />
}

function Plant({ x, z }: { x: number; z: number }) {
  const a = A()
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.3, 0]} material={a.pot}><cylinderGeometry args={[0.3, 0.24, 0.6, 16]} /></mesh>
      <mesh position={[0, 1.25, 0]} material={a.leaf} scale={[1, 1.5, 1]}><sphereGeometry args={[0.5, 16, 12]} /></mesh>
    </group>
  )
}

function Pouf({ x, z, m }: { x: number; z: number; m: THREE.Material }) {
  return <mesh position={[x, 0.22, z]} material={m}><cylinderGeometry args={[0.38, 0.38, 0.44, 24]} /></mesh>
}

function Desk({ x, z }: { x: number; z: number }) {
  const a = A()
  return (
    <group position={[x, 0, z]}>
      <Box p={[0, 0.74, 0]} s={[1.6, 0.05, 0.8]} m={a.wallWood} />
      <Box p={[-0.75, 0.37, 0]} s={[0.05, 0.74, 0.7]} m={a.black} />
      <Box p={[0.75, 0.37, 0]} s={[0.05, 0.74, 0.7]} m={a.black} />
      <Box p={[0, 1.02, -0.15]} s={[0.55, 0.32, 0.03]} m={a.black} />
      <mesh position={[0, 1.02, -0.13]}><planeGeometry args={[0.5, 0.27]} /><meshBasicMaterial color={new THREE.Color(0.5, 0.9, 1.6)} toneMapped={false} /></mesh>
      <Box p={[0, 0.5, 0.75]} s={[0.5, 0.06, 0.5]} m={a.black} />
    </group>
  )
}

const SHIRTS = ['#2d5bd6', '#e8d84a', '#d6456b', '#2f8f4e', '#8a5bd6', '#f08a2c', '#39c2d7']
const SKINS = ['#f1c9a5', '#d9a77c', '#a8704a', '#7a4b2e']

function Person({ x, z, i }: { x: number; z: number; i: number }) {
  const head = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (head.current) head.current.position.y = 1.32 + Math.sin(clock.elapsedTime * 2 + i) * 0.015
  })
  return (
    <group position={[x, 0, z]} rotation={[0, Math.PI, 0]}>
      <mesh position={[0, 0.5, 0]}><boxGeometry args={[0.4, 0.08, 0.4]} /><meshStandardMaterial color="#202126" /></mesh>
      <mesh position={[0, 0.88, 0]}><boxGeometry args={[0.42, 0.55, 0.26]} /><meshStandardMaterial color={SHIRTS[i % SHIRTS.length]} /></mesh>
      <mesh ref={head} position={[0, 1.32, 0]}><sphereGeometry args={[0.16, 16, 12]} /><meshStandardMaterial color={SKINS[i % SKINS.length]} /></mesh>
      <mesh position={[0, 0.5, 0.24]}><boxGeometry args={[0.36, 0.14, 0.4]} /><meshStandardMaterial color="#33384a" /></mesh>
    </group>
  )
}

function Props() {
  const a = A()
  const items: React.ReactNode[] = []
  deskBoxes.forEach((d, i) => {
    items.push(<Desk key={`d${i}`} x={d.x} z={d.z} />)
    if (i % 3 !== 2) items.push(<Person key={`p${i}`} x={d.x} z={d.z + 0.75} i={i} />)
  })
  // plants + poufs along the open-plan edges
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (tile(c, r) !== 'o') continue
    const [x, z] = cellCenter(c, r)
    if ((c * 7 + r * 3) % 11 === 0) items.push(<Plant key={`pl${c},${r}`} x={x + 1.4} z={z + 1.2} />)
  }
  const [lx, lz] = cellCenter(2, 5)
  items.push(<Pouf key="lp1" x={lx} z={lz} m={a.blue} />, <Pouf key="lp2" x={lx + 3} z={lz + 1} m={a.yellow} />)
  const [sx, sz] = cellCenter(2, 2)
  items.push(<Box key="rec" p={[sx + 3, 0.55, sz - 1.4]} s={[3.4, 1.1, 0.8]} m={a.white} />)
  items.push(<mesh key="reclogo" position={[sx + 3, 0.62, sz - 0.99]} rotation={[0, Math.PI, 0]}><planeGeometry args={[1.5, 0.47]} /><primitive object={a.logoWhite} attach="material" /></mesh>)
  return <>{items}</>
}

function EventLogo() {
  const a = A()
  const [x, z] = cellCenter(endCell[0], endCell[1])
  return (
    <mesh position={[x + 1.97, 2.1, z]} rotation={[0, -Math.PI / 2, 0]}>
      <planeGeometry args={[3.2, 1]} />
      <primitive object={a.logoDark} attach="material" />
    </mesh>
  )
}

function Skyline() {
  const a = A()
  const blocks = useMemo(() => {
    let seed = 7
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const out: { p: [number, number, number]; s: [number, number, number] }[] = []
    for (let i = 0; i < 70; i++) {
      const ang = rnd() * Math.PI * 2
      const dist = 45 + rnd() * 120
      const cx = (COLS * CELL) / 2 + Math.cos(ang) * (dist + 45)
      const cz = (ROWS * CELL) / 2 + Math.sin(ang) * dist
      const h = 20 + rnd() * 70
      const top = dist > 100 ? 10 + rnd() * 50 : -6 - rnd() * 14
      out.push({ p: [cx, top - h / 2, cz], s: [6 + rnd() * 12, h, 6 + rnd() * 12] })
    }
    return out
  }, [])
  return (
    <>
      <mesh>
        <sphereGeometry args={[450, 24, 16]} />
        <meshBasicMaterial map={a.sky} side={THREE.BackSide} fog={false} toneMapped={false} />
      </mesh>
      <mesh position={[(COLS * CELL) / 2, -36, (ROWS * CELL) / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[900, 900]} />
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
    return { x, z, pos: data.current.map(() => [(Math.random() - 0.5) * 3.4, 0.3 + Math.random() * 2.8] as [number, number]) }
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
  const [c, r] = broken!.split(',').map(Number)
  const alongX = r === 0 || r === ROWS - 1
  return (
    <>
      {info.pos.map(([off, y], i) => (
        <mesh key={`${broken}-${i}`} ref={(el) => { refs.current[i] = el }} position={[info.x + (alongX ? off : 0), y, info.z + (alongX ? 0 : off)]} material={A().glass}>
          <boxGeometry args={[0.25, 0.25, 0.02]} />
        </mesh>
      ))}
      <mesh visible={false} position={[c, 0, r]} />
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
      <EventLogo />
      {DOOR_ORDER.map((id) => <Door key={id} id={id} />)}
      <Shards />
    </>
  )
}
