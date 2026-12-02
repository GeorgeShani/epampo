import { create } from 'zustand'
import { QUESTIONS, SPARES, type QuizQuestion } from './questions.ts'
import { DOOR_ORDER } from './layout.ts'
import { BOUNCER_LINE, VICTORY_LINE, OK_LINES, WRONG_LINES, formatForSpeech } from './voiceLines.ts'
import { buzz, ding, doorOpen, speak, stopVoice, flicker } from './audio.ts'

export type Phase = 'title' | 'exploring' | 'question' | 'feedback' | 'ejecting' | 'gameover' | 'victory'

interface Game {
  phase: Phase
  lives: number
  doorIdx: number
  question: QuizQuestion | null
  picked: number | null
  correct: boolean | null
  openDoors: string[]
  brokenWindow: string | null
  subtitle: string
  spareIdx: number
  score: number
  start: () => void
  openQuestion: () => void
  answer: (opt: number) => void
  next: () => void
  repeat: () => void
  setSubtitle: (s: string) => void
  finishEject: () => void
  win: () => void
  setBroken: (k: string) => void
  trapsHit: string[]
  toast: string
  tv: number
  hint: string
  talk: string
  boostUntil: number
  setHint: (h: string) => void
  interact: (id: string) => void
  trap: (key: string) => void
}

const fresh = {
  phase: 'exploring' as Phase,
  lives: 2,
  doorIdx: 0,
  question: null,
  picked: null,
  correct: null,
  openDoors: [] as string[],
  brokenWindow: null,
  subtitle: '',
  spareIdx: 0,
  score: 0,
  trapsHit: [] as string[],
  toast: '',
  tv: 1,
  hint: '',
  talk: '',
  boostUntil: 0,
}

const TALK = [
  '“It works on my machine!”',
  '“Did you try turning it off and on again?”',
  '“Shh… I’m in a standup. Door 3 is tricky, by the way.”',
  '“Coffee is in the kitchen. You look like you need it.”',
  '“Careful, the floor plates in the dead ends are not decorative.”',
  '“Docker? Never heard of it. Just kidding, it’s everywhere.”',
  '“Git blame says it was you.”',
  '“Whatever you do, don’t let the EPAM guy catch you.”',
  '“Is it SQL or sequel? Asking for a friend.”',
  '“Nice hands, by the way. Very cartoonish.”',
]

const say = (q: QuizQuestion) => void speak(q.id, formatForSpeech(`${q.question} A, ${q.options[0]}. B, ${q.options[1]}. C, ${q.options[2]}. D, ${q.options[3]}.`))

export const useGame = create<Game>((set, get) => ({
  ...fresh,
  phase: 'title',
  start: () => set({ ...fresh }),
  openQuestion: () => {
    const q = QUESTIONS[get().doorIdx]
    set({ phase: 'question', question: q, picked: null, correct: null })
    document.exitPointerLock?.()
    say(q)
  },
  repeat: () => { const q = get().question; if (q) say(q) },
  answer: (opt) => {
    const s = get()
    if (s.phase !== 'question' || !s.question) return
    const ok = opt === s.question.correct
    stopVoice()
    if (ok) {
      ding()
      const line = OK_LINES[Math.floor(Math.random() * OK_LINES.length)]
      void speak(line.id, line.text)
      set({ phase: 'feedback', picked: opt, correct: true, score: s.score + 1 })
      return
    }
    buzz()
    const lives = s.lives - 1
    if (lives > 0) {
      const line = WRONG_LINES[0]
      void speak(line.id, line.text)
      set({ phase: 'feedback', picked: opt, correct: false, lives })
    } else {
      flicker()
      set({ phase: 'feedback', picked: opt, correct: false, lives: 0 })
      setTimeout(() => {
        if (get().phase === 'feedback' && get().lives === 0) get().next()
      }, 2600)
    }
  },
  next: () => {
    const s = get()
    if (s.phase !== 'feedback') return
    if (s.lives === 0) {
      stopVoice()
      void speak('bouncer', BOUNCER_LINE)
      set({ phase: 'ejecting', subtitle: BOUNCER_LINE })
      document.exitPointerLock?.()
      return
    }
    if (s.correct) {
      const door = DOOR_ORDER[s.doorIdx]
      doorOpen()
      set({ openDoors: [...s.openDoors, door], doorIdx: s.doorIdx + 1, phase: 'exploring', question: null })
    } else {
      // Wrong with lives left: same door, fresh spare question.
      const q = SPARES[s.spareIdx % SPARES.length]
      set({ phase: 'question', question: q, picked: null, correct: null, spareIdx: s.spareIdx + 1 })
      say(q)
    }
  },
  trap: (key) => {
    const s = get()
    if (s.phase !== 'exploring' || s.trapsHit.includes(key)) return
    buzz()
    const lives = s.lives - 1
    setTimeout(() => set({ toast: '' }), 2600)
    if (lives > 0) {
      void speak(WRONG_LINES[1].id, WRONG_LINES[1].text)
      set({ lives, trapsHit: [...s.trapsHit, key], toast: 'TRAP! You lost a life.' })
    } else {
      flicker()
      stopVoice()
      void speak('bouncer', BOUNCER_LINE)
      document.exitPointerLock?.()
      set({ lives: 0, trapsHit: [...s.trapsHit, key], toast: 'TRAP! No lives left…', phase: 'ejecting', subtitle: BOUNCER_LINE })
    }
  },
  setHint: (hint) => { if (get().hint !== hint) set({ hint }) },
  interact: (id) => {
    const s = get()
    if (s.phase !== 'exploring') return
    if (id === 'tv') { set({ tv: (s.tv + 1) % 4 }); ding(); return }
    if (id === 'coffee') {
      set({ boostUntil: performance.now() + 9000, toast: '☕ Fresh coffee! Speed boost for 9 seconds.' })
      ding()
      setTimeout(() => set({ toast: '' }), 2600)
      return
    }
    const line = TALK[Math.floor(Math.random() * TALK.length)]
    set({ talk: line })
    setTimeout(() => { if (get().talk === line) set({ talk: '' }) }, 3800)
  },
  setSubtitle: (subtitle) => set({ subtitle }),
  setBroken: (k) => set({ brokenWindow: k }),
  finishEject: () => set({ phase: 'gameover' }),
  win: () => { stopVoice(); set({ phase: 'victory' }); document.exitPointerLock?.(); ding(); void speak('victory', VICTORY_LINE) },
}))
