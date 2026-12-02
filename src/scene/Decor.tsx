import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { CELL, WALL_H, cellCenter, floorCells, isWindow, tile, wallCells } from '../game/layout.ts'
import { canvasTex } from './assets.ts'

// Mascot sheet quadrants as framed posters, plus whiteboards and code posters.
let cache: ReturnType<typeof build> | null = null
function build() {
  const quads = [0, 1, 2, 3].map(() => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }))
  new THREE.TextureLoader().load('/mascot-sheet.webp', (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace
    quads.forEach((m, i) => {
      const t = tex.clone()
      t.needsUpdate = true
      t.repeat.set(0.5, 0.5)
      t.offset.set(i % 2 === 0 ? 0 : 0.5, i < 2 ? 0.5 : 0)
      m.map = t
      m.needsUpdate = true
    })
  })
  const board = new THREE.MeshBasicMaterial({
    toneMapped: false,
    map: canvasTex(512, 320, (g) => {
      g.fillStyle = '#f7f8fa'; g.fillRect(0, 0, 512, 320)
      g.strokeStyle = '#2d5bd6'; g.lineWidth = 4; g.font = '26px "Comic Sans MS", cursive'; g.fillStyle = '#2d5bd6'
      g.fillText('Sprint plan', 24, 40)
      for (let i = 0; i < 5; i++) { g.strokeRect(30 + i * 92, 70, 76, 50); g.beginPath(); g.moveTo(68 + i * 92, 120); g.lineTo(68 + i * 92, 170); g.stroke() }
      g.fillStyle = '#d6456b'; g.fillText('API  ->  DB  ->  UI', 40, 220)
      g.fillStyle = '#2f8f4e'; g.fillText('SELECT * FROM coffee;', 40, 262)
      g.strokeStyle = '#d6456b'; g.beginPath(); g.arc(430, 235, 40, 0, 6.3); g.stroke()
    }),
  })
  const code = new THREE.MeshBasicMaterial({
    toneMapped: false,
    map: canvasTex(256, 256, (g) => {
      g.fillStyle = '#10131c'; g.fillRect(0, 0, 256, 256)
      g.font = '17px monospace'
      const lines = ['<epam>', '  const you = new Dev()', '  while (alive) {', '    answer(question)', '  }', '  if (lives == 0) {', '    window.kick(you)', '  }', '</epam>']
      lines.forEach((l, i) => { g.fillStyle = i % 3 === 0 ? '#39c2d7' : i % 3 === 1 ? '#9ad17a' : '#e8d84a'; g.fillText(l, 14, 34 + i * 24) })
    }),
  })
  const frame = new THREE.MeshStandardMaterial({ color: '#15171c', roughness: 0.5 })
  const base = new THREE.MeshStandardMaterial({ color: '#23252c', roughness: 0.7 })
  const stripe = new THREE.MeshStandardMaterial({ color: '#39c2d7', emissive: '#39c2d7', emissiveIntensity: 0.6 })
  return { quads, board, code, frame, base, stripe, box: new THREE.BoxGeometry(1, 1, 1), plane: new THREE.PlaneGeometry(1, 1) }
}
const D = () => (cache ??= build())

const hash = (a: number, b: number, c: number) => Math.abs(Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453) % 1

// Walls that already carry furniture/art from the room setup.
const SKIP = (z: string, dc: number, dr: number) =>
  (z === 'g' && dr !== 0) || (z === 'k' && dr === -1) || (z === 'm' && dc !== 0) || (z === 'r' && dr === -1) || (z === 'f' && dr === 1)

export function Decor() {
  const d = D()
  const baseRef = useRef<THREE.InstancedMesh>(null)
  const stripeRef = useRef<THREE.InstancedMesh>(null)

  const walls = useMemo(() => wallCells.filter(([c, r]) => !isWindow(c, r) && ([[1, 0], [-1, 0], [0, 1], [0, -1]] as [number, number][]).some(([dc, dr]) => tile(c + dc, r + dr) !== '#')), [])
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    walls.forEach(([c, r], i) => {
      const [x, z] = cellCenter(c, r)
      m.compose(new THREE.Vector3(x, 0.11, z), new THREE.Quaternion(), new THREE.Vector3(CELL + 0.07, 0.22, CELL + 0.07))
      baseRef.current?.setMatrixAt(i, m)
      m.compose(new THREE.Vector3(x, 1.05, z), new THREE.Quaternion(), new THREE.Vector3(CELL + 0.04, 0.05, CELL + 0.04))
      stripeRef.current?.setMatrixAt(i, m)
    })
    if (baseRef.current) baseRef.current.instanceMatrix.needsUpdate = true
    if (stripeRef.current) stripeRef.current.instanceMatrix.needsUpdate = true
  }, [walls])

  const items = useMemo(() => {
    const out: { key: string; x: number; z: number; ry: number; kind: string; q: number }[] = []
    for (const [c, r, zone] of floorCells) {
      const t = tile(c, r)
      if (zone === 'T' || /\d/.test(t)) continue
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as [number, number][]) {
        if (tile(c + dc, r + dr) !== '#' || isWindow(c + dc, r + dr) || SKIP(zone, dc, dr)) continue
        const h = hash(c, r, dc * 3 + dr)
        if (h > 0.42) continue
        const [x, z] = cellCenter(c, r)
        const kind = zone === 'o' || zone === 'm' ? (h < 0.14 ? 'board' : h < 0.28 ? 'code' : 'poster') : zone === 'k' ? (h < 0.2 ? 'code' : 'poster') : 'poster'
        out.push({ key: `${c},${r},${dc},${dr}`, x: x + dc * (CELL / 2 - 0.03), z: z + dr * (CELL / 2 - 0.03), ry: Math.atan2(-dc, -dr), kind, q: Math.floor(h * 100) % 4 })
      }
    }
    return out
  }, [])

  return (
    <>
      <instancedMesh ref={baseRef} args={[d.box, d.base, walls.length]} frustumCulled={false} />
      <instancedMesh ref={stripeRef} args={[d.box, d.stripe, walls.length]} frustumCulled={false} />
      {items.map((it) => {
        const w = it.kind === 'board' ? 2.4 : 1.15
        const h = it.kind === 'board' ? 1.5 : 1.15
        const mat = it.kind === 'board' ? d.board : it.kind === 'code' ? d.code : d.quads[it.q]
        return (
          <group key={it.key} position={[it.x, WALL_H / 2 + 0.1, it.z]} rotation={[0, it.ry, 0]}>
            <mesh geometry={d.box} material={d.frame} scale={[w + 0.12, h + 0.12, 0.03]} />
            <mesh geometry={d.plane} material={mat} position={[0, 0, 0.02]} scale={[w, h, 1]} />
          </group>
        )
      })}
    </>
  )
}
