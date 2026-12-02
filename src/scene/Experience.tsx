import { Canvas } from '@react-three/fiber'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import { Office } from './Office.tsx'
import { Player } from './Player.tsx'
import { Ejection } from './Ejection.tsx'
import { Hands } from './Hands.tsx'

export function Experience() {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ fov: 72, near: 0.08, far: 700, position: [6, 1.65, 6] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
    >
      <fog attach="fog" args={['#c3d0e6', 90, 420]} />
      <Office />
      <Player />
      <Ejection />
      <Hands />
      <EffectComposer multisampling={0}>
        <Bloom intensity={0.7} luminanceThreshold={1} mipmapBlur />
        <Vignette eskil={false} offset={0.25} darkness={0.55} />
      </EffectComposer>
    </Canvas>
  )
}
