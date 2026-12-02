let ctx: AudioContext | null = null
let master: GainNode
let voiceGain: GainNode
const buffers = new Map<string, AudioBuffer | null>()
let voiceSrc: AudioBufferSourceNode | null = null

async function load(url: string): Promise<AudioBuffer | null> {
  if (buffers.has(url)) return buffers.get(url)!
  try {
    const res = await fetch(url)
    const ct = res.headers.get('content-type') ?? ''
    if (!res.ok || ct.includes('text/html')) throw new Error('missing')
    const buf = await ctx!.decodeAudioData(await res.arrayBuffer())
    buffers.set(url, buf)
    return buf
  } catch {
    buffers.set(url, null)
    return null
  }
}

export async function unlockAudio(preloadIds: string[]) {
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    voiceGain = ctx.createGain()
    voiceGain.gain.value = 1.3
    voiceGain.connect(master)
    master.connect(ctx.destination)
  }
  await ctx.resume()
  void load('/kick.mp3')
  void load('/wilhelm-scream.mp3')
  preloadIds.forEach((id) => void load(`/audio/voice/${id}.mp3`))
}

function playBuffer(buf: AudioBuffer, gain: GainNode | AudioNode = master) {
  const src = ctx!.createBufferSource()
  src.buffer = buf
  src.connect(gain)
  src.start()
  return src
}

export function stopVoice() {
  try { voiceSrc?.stop() } catch { /* already stopped */ }
  voiceSrc = null
  window.speechSynthesis?.cancel()
}

/** Plays a pre-generated Qwen3-TTS clip; falls back to the browser voice if the clip is missing. */
export async function speak(id: string, fallbackText: string) {
  if (!ctx) return
  stopVoice()
  const buf = await load(`/audio/voice/${id}.mp3`)
  if (buf) { voiceSrc = playBuffer(buf, voiceGain); return }
  if ('speechSynthesis' in window) {
    const u = new SpeechSynthesisUtterance(fallbackText)
    u.rate = 1.15
    u.pitch = 1.25
    window.speechSynthesis.speak(u)
  }
}

export async function sfx(name: 'kick' | 'wilhelm') {
  if (!ctx) return
  const buf = await load(name === 'kick' ? '/kick.mp3' : '/wilhelm-scream.mp3')
  if (buf) playBuffer(buf)
}

function tone(freq: number, dur: number, type: OscillatorType, vol: number, delay = 0, slideTo?: number) {
  if (!ctx) return
  const t = ctx.currentTime + delay
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(master)
  o.start(t)
  o.stop(t + dur)
}

export const ding = () => { tone(880, 0.35, 'sine', 0.2); tone(1320, 0.5, 'sine', 0.15, 0.1) }
export const buzz = () => tone(140, 0.45, 'sawtooth', 0.2, 0, 70)
export const doorOpen = () => tone(220, 0.6, 'triangle', 0.15, 0, 440)
export const flicker = () => { for (let i = 0; i < 5; i++) tone(90 + i * 20, 0.08, 'square', 0.08, i * 0.12) }

/** Soft carpet footstep: low thump + filtered noise burst, slightly randomised. */
export function footstep(run = false) {
  if (!ctx) return
  const t = ctx.currentTime
  const len = Math.floor(ctx.sampleRate * 0.1)
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2)
  const src = ctx.createBufferSource()
  src.buffer = buf
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 380 + Math.random() * 220
  const g = ctx.createGain()
  g.gain.value = run ? 0.55 : 0.4
  src.connect(lp).connect(g).connect(master)
  src.start(t)
  tone(70 + Math.random() * 18, 0.12, 'sine', run ? 0.32 : 0.24, 0, 45)
}
