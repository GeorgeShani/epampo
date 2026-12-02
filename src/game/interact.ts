import { props } from './layout.ts'

export interface Interactable { id: string; x: number; z: number; r: number; label: string }

export const interactables: Interactable[] = [
  { id: 'tv', x: 36, z: 26.3, r: 4.2, label: 'change the TV channel' },
  { id: 'coffee', x: 64, z: 6.4, r: 3.6, label: 'grab a coffee (speed boost)' },
]
props.filter((p) => p.k === 'desk').forEach((p, i) => {
  if (i % 3 !== 2) interactables.push({ id: `w${i}`, x: p.x, z: p.z + 0.78, r: 2.5, label: 'talk to your colleague' })
})

/** Live positions of wandering colleagues, written by the scene every frame. */
export const npcPos: { x: number; z: number }[] = Array.from({ length: 6 }, () => ({ x: -999, z: -999 }))
export const WALKERS = [
  { x0: 8, x1: 17, z: 9, speed: 0.9, shirt: '#d6456b', hair: '#2a1b12' },
  { x0: 22, x1: 50, z: 27, speed: 1.1, shirt: '#8a5bd6', hair: '#c8a03a' },
  { x0: 47, x1: 80, z: 9, speed: 1.0, shirt: '#2f8f4e', hair: '#1c1c1c' },
  { x0: 80, x1: 110, z: 41, speed: 1.2, shirt: '#f08a2c', hair: '#5a3220' },
  { x0: 80, x1: 122, z: 64, speed: 1.0, shirt: '#39c2d7', hair: '#101010' },
  { x0: 6, x1: 46, z: 61, speed: 1.15, shirt: '#e8d84a', hair: '#7a3b1e' },
]
export const WALKER_INTERACT_R = 2.4
