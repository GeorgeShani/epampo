// Pre-generates every voice line with Qwen3-TTS (VoiceDesign) so the game plays instantly and offline.
// Usage: bun run voice   (optional: HF_TOKEN=hf_... for more ZeroGPU quota)
import { Client } from '@gradio/client'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { LINES, VOICE_DESCRIPTION } from '../src/game/voiceLines.ts'

const OUT = 'public/audio/voice'
mkdirSync(OUT, { recursive: true })
const manifestPath = `${OUT}/manifest.json`
const manifest: Record<string, string> = existsSync(manifestPath)
  ? JSON.parse(readFileSync(manifestPath, 'utf8'))
  : {}

const token = process.env.HF_TOKEN
const client = await Client.connect('Qwen/Qwen3-TTS', token ? ({ hf_token: token } as never) : undefined)

for (const line of LINES) {
  const hash = createHash('sha1').update(line.text + VOICE_DESCRIPTION).digest('hex')
  const mp3 = `${OUT}/${line.id}.mp3`
  if (manifest[line.id] === hash && existsSync(mp3)) continue
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      console.log(`[${line.id}] generating (attempt ${attempt})`)
      const res = await client.predict('/generate_voice_design', [line.text, 'English', VOICE_DESCRIPTION])
      const [audio, status] = res.data as [{ url?: string; path?: string }, string]
      if (!audio?.url) throw new Error(String(status))
      const buf = Buffer.from(await (await fetch(audio.url)).arrayBuffer())
      const tmp = `${OUT}/${line.id}.tmp`
      writeFileSync(tmp, buf)
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-codec:a', 'libmp3lame', '-q:a', '4', mp3])
      unlinkSync(tmp)
      manifest[line.id] = hash
      writeFileSync(manifestPath, JSON.stringify(manifest, null, 2))
      break
    } catch (e) {
      console.error(`[${line.id}] failed:`, (e as Error).message)
      await new Promise((r) => setTimeout(r, 4000 * attempt))
    }
  }
}
console.log('done')
