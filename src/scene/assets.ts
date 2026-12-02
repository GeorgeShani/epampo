import * as THREE from 'three'

export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = false) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

export function logoTexture(bg: string | null, ink = '#464547') {
  return canvasTex(512, 160, (g) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, 512, 160) }
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    g.font = 'bold 120px "Arial Narrow", Arial, sans-serif'
    g.fillStyle = ink
    g.fillText('epam', 256, 86)
    g.strokeStyle = '#39c2d7'
    g.lineWidth = 16
    g.lineCap = 'round'
    g.lineJoin = 'round'
    g.beginPath(); g.moveTo(52, 40); g.lineTo(22, 80); g.lineTo(52, 120); g.stroke()
    g.beginPath(); g.moveTo(460, 40); g.lineTo(490, 80); g.lineTo(460, 120); g.stroke()
  })
}

function carpet(base: string, speck: string) {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = base
    g.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = Math.random() > 0.5 ? speck : 'rgba(0,0,0,0.12)'
      g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2)
    }
  }, true)
}

let cache: ReturnType<typeof build> | null = null
function build() {
  const blueCarpet = new THREE.MeshStandardMaterial({ map: carpet('#2f4a9e', 'rgba(255,255,255,0.18)'), roughness: 1 })
  const greyCarpet = new THREE.MeshStandardMaterial({ map: carpet('#9a9da3', 'rgba(255,255,255,0.3)'), roughness: 1 })
  return {
    blueCarpet,
    greyCarpet,
    wallLight: new THREE.MeshStandardMaterial({ color: '#e4e7ee', roughness: 0.85 }),
    wallNavy: new THREE.MeshStandardMaterial({ color: '#233a8c', roughness: 0.8 }),
    wallWood: new THREE.MeshStandardMaterial({ color: '#c49a6a', roughness: 0.7 }),
    wallConcrete: new THREE.MeshStandardMaterial({ color: '#9aa0a8', roughness: 0.95 }),
    trapPlate: new THREE.MeshStandardMaterial({ color: '#4a2328', roughness: 0.6 }),
    ceiling: new THREE.MeshStandardMaterial({ color: '#1a1b20', roughness: 0.9 }),
    led: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.4, 2.4), toneMapped: false }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#bcd8f2', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1 }),
    frame: new THREE.MeshStandardMaterial({ color: '#16181d', roughness: 0.5, metalness: 0.6 }),
    white: new THREE.MeshStandardMaterial({ color: '#f3f4f6', roughness: 0.4 }),
    blue: new THREE.MeshStandardMaterial({ color: '#2d5bd6', roughness: 0.6 }),
    yellow: new THREE.MeshStandardMaterial({ color: '#e8d84a', roughness: 0.6 }),
    purple: new THREE.MeshStandardMaterial({ color: '#8a5bd6', roughness: 0.6 }),
    black: new THREE.MeshStandardMaterial({ color: '#202126', roughness: 0.5 }),
    leaf: new THREE.MeshStandardMaterial({ color: '#2f8f4e', roughness: 0.9 }),
    pot: new THREE.MeshStandardMaterial({ color: '#c9ccd2', roughness: 0.7 }),
    screen: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.9, 1.6), toneMapped: false }),
    cyan: new THREE.MeshStandardMaterial({ color: '#39c2d7', emissive: '#39c2d7', emissiveIntensity: 1.6 }),
    charcoal: new THREE.MeshStandardMaterial({ color: '#464547', roughness: 0.5, metalness: 0.2 }),
    logoWhite: new THREE.MeshBasicMaterial({ map: logoTexture('#ffffff'), toneMapped: false }),
    logoDark: new THREE.MeshBasicMaterial({ map: logoTexture(null, '#f4f4f4'), transparent: true, toneMapped: false }),
    logoChest: new THREE.MeshBasicMaterial({ map: logoTexture(null, '#f4f4f4'), transparent: true, toneMapped: false }),
    boxGeo: new THREE.BoxGeometry(1, 1, 1),
    sky: canvasTex(8, 256, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, 256)
      gr.addColorStop(0, '#5f86c9'); gr.addColorStop(0.6, '#a9c4ea'); gr.addColorStop(1, '#f1e3cf')
      g.fillStyle = gr; g.fillRect(0, 0, 8, 256)
    }),
  }
}
export const assets = () => (cache ??= build())

export function numberTexture(n: string) {
  return canvasTex(128, 64, (g) => {
    g.fillStyle = '#14161c'; g.fillRect(0, 0, 128, 64)
    g.fillStyle = '#39c2d7'; g.font = 'bold 40px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText(`DOOR ${n === '0' ? '10' : n}`, 64, 34)
  })
}
