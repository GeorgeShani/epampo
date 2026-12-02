// Mutable per-frame player state, read by the scene (not React state, so no re-renders).
export const player = { x: 6, z: 6, yaw: -Math.PI / 2, pitch: 0, speed: 0, bob: 0 }
