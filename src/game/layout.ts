// 1 char = 1 cell (CELL metres). '#' wall, '.' floor, S start, E end, digits = locked doors (1..9, then 0 = 10th).
export const CELL = 4
export const WALL_H = 3.4

// 'o' = open-plan office floor (desks + people), 'T' = trap plate (costs a life, dead-end tunnels).
const GRID: string[][] = Array.from({ length: 15 }, () => Array.from({ length: 31 }, () => '#'))
const carve = (c0: number, r0: number, c1: number, r1: number, ch = '.') => {
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) GRID[r][c] = ch
}
carve(1, 1, 5, 3) // A: start lobby
carve(7, 1, 15, 4, 'o') // B: open office
carve(9, 5, 9, 7); // trap alcove
GRID[7][9] = 'T'
carve(17, 3, 22, 3) // tunnel east
carve(22, 4, 22, 8) // tunnel south
carve(17, 9, 27, 12, 'o') // C: big open office
carve(25, 13, 25, 13, 'T') // trap nook off C
carve(11, 11, 15, 11) // tunnel west
carve(1, 8, 10, 13, 'o') // D: open office
carve(1, 5, 3, 6) // E: lounge
carve(5, 5, 6, 6) // F: finish room
carve(20, 4, 20, 5); GRID[5][20] = 'T' // trap nook off tunnel
GRID[2][2] = 'S'
GRID[6][6] = 'E'
const place: [string, number, number][] = [
  ['1', 6, 2], ['2', 16, 3], ['3', 18, 3], ['4', 20, 3], ['5', 22, 5],
  ['6', 22, 7], ['7', 16, 11], ['8', 13, 11], ['9', 3, 7], ['0', 4, 5],
]
for (const [ch, c, r] of place) GRID[r][c] = ch
const MAP = GRID.map((row) => row.join(''))

/** Desk blocks in open offices (also used for collision). */
export const deskBoxes: { x: number; z: number; hx: number; hz: number }[] = []
for (let r = 0; r < MAP.length; r++)
  for (let c = 0; c < MAP[0].length; c++)
    if (MAP[r][c] === 'o' && c % 2 === 0 && r % 2 === 1) deskBoxes.push({ x: c * 4 + 2, z: r * 4 + 2, hx: 1.1, hz: 0.7 })

export const ROWS = MAP.length
export const COLS = MAP[0].length
export const DOOR_ORDER = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']

export const tile = (c: number, r: number): string => MAP[r]?.[c] ?? '#'
export const cellCenter = (c: number, r: number): [number, number] => [c * CELL + CELL / 2, r * CELL + CELL / 2]
export const worldToCell = (x: number, z: number): [number, number] => [Math.floor(x / CELL), Math.floor(z / CELL)]
const isBorder = (c: number, r: number) => c === 0 || r === 0 || c === COLS - 1 || r === ROWS - 1

export const wallCells: [number, number][] = []
export const floorCells: [number, number, string][] = []
export const doorCells: Record<string, [number, number]> = {}
export let startCell: [number, number] = [1, 1]
export let endCell: [number, number] = [6, 6]
for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < COLS; c++) {
    const t = tile(c, r)
    if (t === '#') wallCells.push([c, r])
    else {
      floorCells.push([c, r, t])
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
  for (const d of deskBoxes) {
    const px = Math.max(d.x - d.hx, Math.min(x, d.x + d.hx))
    const pz = Math.max(d.z - d.hz, Math.min(z, d.z + d.hz))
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
  const cells: [number, number][] = []
  let cur: string | null | undefined = `${gc},${gr}`
  while (cur) {
    const [c, r] = cur.split(',').map(Number)
    cells.unshift([c, r])
    cur = seen.get(cur)
  }
  const path: [number, number][] = [[x, z], ...cells.slice(1).map(([c, r]) => cellCenter(c, r))]
  const [wc, wr, dc, dr] = win
  const [gx, gz] = cellCenter(gc, gr)
  path.push([gx + dc * (CELL / 2 - 0.9), gz + dr * (CELL / 2 - 0.9)])
  return { path, window: [wc, wr], out: [dc, dr] }
}
