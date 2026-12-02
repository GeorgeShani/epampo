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
    concrete: new THREE.MeshStandardMaterial({ color: '#a9adb3', roughness: 0.55 }),
    taupe: new THREE.MeshStandardMaterial({ map: carpet('#6e665c', 'rgba(255,255,255,0.12)'), roughness: 1 }),
    purpleRug: new THREE.MeshStandardMaterial({ color: '#8f6bc4', roughness: 0.9 }),
    violetWall: new THREE.MeshStandardMaterial({ color: '#3b3a86', roughness: 0.9 }),
    cream: new THREE.MeshStandardMaterial({ color: '#dcd7cb', roughness: 0.8 }),
    steel: new THREE.MeshStandardMaterial({ color: '#b9bcc2', roughness: 0.25, metalness: 0.9 }),
    iridescent: new THREE.MeshBasicMaterial({ map: canvasTex(256, 64, (g) => { const gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, '#d9822b'); gr.addColorStop(0.3, '#9a5aa8'); gr.addColorStop(0.55, '#4fa07a'); gr.addColorStop(0.8, '#d97a5a'); gr.addColorStop(1, '#c98a2b'); g.fillStyle = gr; g.fillRect(0, 0, 256, 64) }), toneMapped: false }),
    beanBag: new THREE.MeshStandardMaterial({ color: '#5a68b8', roughness: 1 }),
    neon: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.2, 3), toneMapped: false }),
    violetLed: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.5, 3), toneMapped: false }),
    ceilGrey: new THREE.MeshStandardMaterial({ color: '#7c7f86', roughness: 1 }),
    ceilViolet: new THREE.MeshStandardMaterial({ color: '#3a3880', roughness: 1 }),
    pink: new THREE.MeshStandardMaterial({ color: '#b04a86', roughness: 0.7 }),
    baffle: new THREE.MeshStandardMaterial({ color: '#4a4670', roughness: 0.9 }),
    neonGlyphs: [0, 1, 2].map((i) => new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvasTex(256, 256, (g) => {
      g.fillStyle = '#23244f'; g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill()
      g.strokeStyle = '#fff'; g.lineWidth = 12; g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = '#9fb4ff'; g.shadowBlur = 24
      g.beginPath()
      if (i === 0) { g.moveTo(80, 80); g.lineTo(176, 176); g.moveTo(176, 80); g.lineTo(80, 176) }
      else if (i === 1) { g.rect(80, 80, 96, 96) }
      else { g.moveTo(128, 70); g.lineTo(184, 176); g.lineTo(72, 176); g.closePath() }
      g.stroke()
    }) })),
    mascotLogo: (() => { const t = new THREE.TextureLoader().load('/mascot-logo.webp'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) })(),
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
  return canvasTex(512, 160, (g) => {
    g.fillStyle = '#14161c'; g.fillRect(0, 0, 512, 160)
    g.strokeStyle = '#39c2d7'; g.lineWidth = 6; g.strokeRect(6, 6, 500, 148)
    g.fillStyle = '#39c2d7'; g.font = 'bold 96px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText(`DOOR ${n === '0' ? '10' : n}`, 256, 86, 470)
  })
}
