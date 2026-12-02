// 1 char = 1 cell (CELL metres).
// '#' wall · S start · E finish · digits = locked doors (1..9 then 0 = 10th) · T trap plate
// zones: r reception · g gaming room · k kitchen · m meeting room · o open office · f finish lounge · '.' zig-zag passage
export const CELL = 4
export const WALL_H = 3.4

const GRID: string[][] = Array.from({ length: 19 }, () => Array.from({ length: 31 }, () => '#'))
const carve = (c0: number, r0: number, c1: number, r1: number, ch = '.') => {
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) GRID[r][c] = ch
}
const cells = (ch: string, ...pts: [number, number][]) => pts.forEach(([c, r]) => (GRID[r][c] = ch))

// Rooms
export const ROOMS = {
  r: [1, 1, 6, 3], // reception
  g: [5, 6, 12, 10], // gaming room
  k: [11, 1, 20, 4], // kitchen
  m: [19, 7, 27, 10], // meeting room
  o: [19, 14, 29, 17], // open office A
  d: [1, 12, 12, 17], // open office B
  f: [1, 5, 3, 6], // finish lounge
} as const
carve(...ROOMS.r, 'r')
carve(...ROOMS.g, 'g')
carve(...ROOMS.k, 'k')
carve(...ROOMS.m, 'm')
carve(...ROOMS.o, 'o')
carve(...ROOMS.d, 'o')
carve(...ROOMS.f, 'f')

// Zig-zag passages: every door sits right after a bend.
cells('.', [7, 3], [8, 3], [8, 4], [8, 5], [8, 6]) // reception -> gaming (door 1 at 8,5)
cells('.', [13, 8], [14, 8], [14, 7], [14, 6], [14, 5]) // gaming -> kitchen (door 2 at 14,6)
cells('.', [15, 8], [16, 8], [17, 8]) // trap dead end
cells('.', [21, 2], [22, 2], [22, 3], [22, 4], [22, 5], [22, 6]) // kitchen -> meeting (door 3 at 22,5)
cells('.', [23, 2], [24, 2], [25, 2]) // trap dead end
cells('.', [23, 11], [23, 12], [24, 12], [25, 12], [26, 12], [26, 13]) // meeting -> office A (doors 4, 5)
cells('.', [18, 16], [17, 16], [17, 15], [17, 14], [17, 13], [17, 12], [16, 12], [15, 12], [15, 13], [14, 13], [13, 13]) // office A -> B (doors 6, 7, 8)
cells('.', [16, 16], [15, 16]) // trap dead end
cells('.', [1, 11], [1, 10], [1, 9], [2, 9], [2, 8], [2, 7]) // office B -> finish (doors 9, 0)
cells('T', [17, 8], [25, 2], [15, 16])
GRID[2][2] = 'S'
GRID[5][2] = 'E'
for (const [ch, c, r] of [
  ['1', 8, 5], ['2', 14, 6], ['3', 22, 5], ['4', 24, 12], ['5', 26, 13],
  ['6', 17, 13], ['7', 16, 12], ['8', 14, 13], ['9', 1, 10], ['0', 2, 8],
] as [string, number, number][]) GRID[r][c] = ch

const MAP = GRID.map((row) => row.join(''))
export const ROWS = MAP.length
export const COLS = MAP[0].length
export const DOOR_ORDER = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']

export const tile = (c: number, r: number): string => MAP[r]?.[c] ?? '#'
export const cellCenter = (c: number, r: number): [number, number] => [c * CELL + CELL / 2, r * CELL + CELL / 2]
export const worldToCell = (x: number, z: number): [number, number] => [Math.floor(x / CELL), Math.floor(z / CELL)]
const isBorder = (c: number, r: number) => c === 0 || r === 0 || c === COLS - 1 || r === ROWS - 1

export function zoneOf(c: number, r: number): string {
  const t = tile(c, r)
  if (t === 'S') return 'r'
  if (t === 'E') return 'f'
  if (t === '#') return '#'
  return /\d|T/.test(t) ? '.' : t
}

export const wallCells: [number, number][] = []
export const floorCells: [number, number, string][] = []
export const doorCells: Record<string, [number, number]> = {}
export let startCell: [number, number] = [2, 2]
export let endCell: [number, number] = [2, 5]
for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < COLS; c++) {
    const t = tile(c, r)
    if (t === '#') wallCells.push([c, r])
    else {
      floorCells.push([c, r, zoneOf(c, r) === '.' && t === 'T' ? 'T' : zoneOf(c, r)])
      if (t === 'S') startCell = [c, r]
      if (t === 'E') endCell = [c, r]
      if (/\d/.test(t)) doorCells[t] = [c, r]
    }
  }
}

export const isWindow = (c: number, r: number) => tile(c, r) === '#' && isBorder(c, r)

export function isSolid(c: number, r: number, open: string[]): boolean {
  const t = tile(c, r)
  if (t === '#') return true
  if (/\d/.test(t) && !open.includes(t)) return true
  return false
}

// ---- Furniture placed per room (world metres). hx/hz > 0 means the player collides with it.
export interface Prop { k: string; x: number; z: number; hx: number; hz: number; ry?: number; i?: number }
export const props: Prop[] = []
const add = (k: string, x: number, z: number, hx = 0, hz = 0, ry = 0) => props.push({ k, x, z, hx, hz, ry, i: props.length })

// Reception: white <epam> desk, blue sofa + poufs, palm
add('recdesk', 14, 5.2, 2.1, 0.55)
add('sofa', 22, 11.5, 1.1, 0.7)
add('pouf', 18, 10.5, 0.4, 0.4); add('pouf', 19.2, 11.6, 0.4, 0.4)
add('palm', 25, 6.2, 0.4, 0.4)
// Gaming room: bean bags, TV
for (const [x, z] of [[30, 38], [37, 35], [44, 39], [47, 31]] as [number, number][]) add('bean', x, z, 0.75, 0.75)
add('tv', 36, 24.3, 0, 0)
// Kitchen: long table + chairs, bar counter + stools
add('table', 56, 12.5, 3.6, 1.0)
add('bar', 68, 5.6, 3.3, 0.5)
add('plant', 82, 18, 0.35, 0.35)
add('coffee', 64, 4.55, 0, 0)
add('finishdesk', 10, 21.3, 1.05, 0.5)
// Meeting room: big table, purple armchairs, pod
add('table', 94, 36, 4, 1.0)
add('armchair', 108, 31.5, 0.6, 0.6); add('armchair', 108, 34.2, 0.6, 0.6)
add('pod', 82, 29.2, 1.3, 1.0)
// Open offices: desks with people
for (const x of [82, 90, 98, 114, 122]) for (const z of [60, 68]) add('desk', x, z, 1.0, 0.75)
for (const x of [10, 18, 26, 34, 42]) for (const z of [56, 65]) add('desk', x, z, 1.0, 0.75)
add('pod', 14, 70.4, 1.3, 1.0); add('pod', 22, 70.4, 1.3, 1.0)
add('plant', 6, 50, 0.35, 0.35)

export function resolveCollision(x: number, z: number, radius: number, open: string[]): [number, number] {
  const [cc, cr] = worldToCell(x, z)
  for (let pass = 0; pass < 2; pass++) {
    for (let r = cr - 1; r <= cr + 1; r++) {
      for (let c = cc - 1; c <= cc + 1; c++) {
        if (!isSolid(c, r, open)) continue
        const minX = c * CELL, maxX = minX + CELL, minZ = r * CELL, maxZ = minZ + CELL
        const px = Math.max(minX, Math.min(x, maxX))
        const pz = Math.max(minZ, Math.min(z, maxZ))
        const dx = x - px, dz = z - pz
        const d2 = dx * dx + dz * dz
        if (d2 < radius * radius) {
          if (d2 < 1e-6) { x += radius; continue }
          const d = Math.sqrt(d2)
          x += (dx / d) * (radius - d)
          z += (dz / d) * (radius - d)
        }
      }
    }
  }
  for (const p of props) {
    if (p.hx <= 0) continue
    const px = Math.max(p.x - p.hx, Math.min(x, p.x + p.hx))
    const pz = Math.max(p.z - p.hz, Math.min(z, p.z + p.hz))
    const dx = x - px, dz = z - pz
    const d2 = dx * dx + dz * dz
    if (d2 < radius * radius && d2 > 1e-6) {
      const m = Math.sqrt(d2)
      x += (dx / m) * (radius - m)
      z += (dz / m) * (radius - m)
    }
  }
  return [x, z]
}

const DIRS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]]

export interface WindowPlan {
  path: [number, number][] // world-space x,z polyline from the player to the glass
  window: [number, number] // broken window cell
  out: [number, number] // outward unit direction
}

/** BFS to the nearest floor cell that touches an exterior window; doors count as passable. */
export function planWindowExit(x: number, z: number): WindowPlan {
  const [sc, sr] = worldToCell(x, z)
  const seen = new Map<string, string | null>([[`${sc},${sr}`, null]])
  const queue: [number, number][] = [[sc, sr]]
  let goal: [number, number] | null = null
  let win: [number, number, number, number] = [0, 0, 0, 0]
  while (queue.length && !goal) {
    const [c, r] = queue.shift()!
    for (const [dc, dr] of DIRS) {
      if (isWindow(c + dc, r + dr)) { goal = [c, r]; win = [c + dc, r + dr, dc, dr]; break }
    }
    if (goal) break
    for (const [dc, dr] of DIRS) {
      const nc = c + dc, nr = r + dr
      const k = `${nc},${nr}`
      if (seen.has(k) || tile(nc, nr) === '#') continue
      seen.set(k, `${c},${r}`)
      queue.push([nc, nr])
    }
  }
  const [gc, gr] = goal ?? [sc, sr]
  const path2: [number, number][] = []
  let cur: string | null | undefined = `${gc},${gr}`
  while (cur) {
    const [c, r] = cur.split(',').map(Number)
    path2.unshift([c, r])
    cur = seen.get(cur)
  }
  const path: [number, number][] = [[x, z], ...path2.slice(1).map(([c, r]) => cellCenter(c, r))]
  const [wc, wr, dc, dr] = win
  const [gx, gz] = cellCenter(gc, gr)
  path.push([gx + dc * (CELL / 2 - 0.9), gz + dr * (CELL / 2 - 0.9)])
  return { path, window: [wc, wr], out: [dc, dr] }
}
