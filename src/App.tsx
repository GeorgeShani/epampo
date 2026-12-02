import { useEffect } from 'react'
import { Experience } from './scene/Experience.tsx'
import { useGame } from './game/store.ts'
import { unlockAudio, stopVoice } from './game/audio.ts'
import { LINES } from './game/voiceLines.ts'
import { player } from './game/player.ts'
import { cellCenter, startCell } from './game/layout.ts'
import './App.css'

if (import.meta.env.DEV) Object.assign(window, { __game: useGame, __player: player })

function begin() {
  const [x, z] = cellCenter(startCell[0], startCell[1])
  player.x = x + 1
  player.z = z
  player.yaw = -Math.PI / 2
  player.pitch = 0
  stopVoice()
  void unlockAudio(LINES.map((l) => l.id))
  useGame.getState().start()
  document.querySelector('canvas')?.requestPointerLock?.()
}

function Hearts() {
  const lives = useGame((s) => s.lives)
  return (
    <div className="hearts" aria-label={`${lives} lives left`}>
      {[0, 1].map((i) => (
        <span key={i} className={i < lives ? 'heart on' : 'heart off'}>♥</span>
      ))}
    </div>
  )
}

function Toast() {
  const t = useGame((s) => s.toast)
  return t ? <div className="toast">{t}</div> : null
}

function Hint() {
  const hint = useGame((s) => s.hint)
  const talk = useGame((s) => s.talk)
  return (
    <>
      {talk && <div className="talk">{talk}</div>}
      <div className={hint ? 'hint act' : 'hint'}>{hint || 'WASD to walk · mouse (click) to look · Q/E to turn · Shift to run · F to interact'}</div>
    </>
  )
}

function Hud() {
  const doorIdx = useGame((s) => s.doorIdx)
  const phase = useGame((s) => s.phase)
  if (phase === 'title' || phase === 'gameover' || phase === 'victory') return null
  return (
    <>
      <div className="hud">
        <Hearts />
        <img className="hud-mascot" src="/mascot-logo.webp" alt="" />
        <div className="door-count">Door <b>{Math.min(doorIdx + 1, 10)}</b> / 10</div>
      </div>
      {phase === 'exploring' && <Hint />}
    </>
  )
}

function Question() {
  const { phase, question, picked, correct, lives } = useGame()
  const answer = useGame((s) => s.answer)
  const next = useGame((s) => s.next)
  const repeat = useGame((s) => s.repeat)
  if (!question || (phase !== 'question' && phase !== 'feedback')) return null
  return (
    <div className="qpanel" role="dialog" aria-label="Question">
      <div className="qtext">{question.question}</div>
      <div className="options">
        {question.options.map((o, i) => {
          let cls = 'opt'
          if (phase === 'feedback') {
            if (i === question.correct) cls += ' right'
            else if (i === picked) cls += ' wrong'
          }
          return (
            <button key={i} className={cls} disabled={phase === 'feedback'} onClick={() => answer(i)}>
              <span className="key">{i + 1}</span>
              {o}
            </button>
          )
        })}
      </div>
      {phase === 'question' && <button className="link" onClick={repeat}>🔊 Repeat (R)</button>}
      {phase === 'feedback' && (
        <div className={`feedback ${correct ? 'good' : 'bad'}`}>
          <div>
            <b>{correct ? 'Correct!' : lives > 0 ? `Wrong! ${lives} ${lives === 1 ? 'life' : 'lives'} left.` : 'Wrong! No lives left…'}</b> {question.explanation}
          </div>
          {(correct || lives > 0) && (
            <button className="primary" onClick={next}>{correct ? 'Open the door ⏎' : 'Try another question ⏎'}</button>
          )}
        </div>
      )}
    </div>
  )
}

function Subtitles() {
  const phase = useGame((s) => s.phase)
  const sub = useGame((s) => s.subtitle)
  if (phase !== 'ejecting' || !sub) return null
  return <div className="subtitle">“{sub}”</div>
}

function Title() {
  const phase = useGame((s) => s.phase)
  if (phase !== 'title') return null
  return (
    <div className="overlay title">
      <img className="mascot-logo" src="/mascot-logo.webp" alt="EPAM Inside" />
      <h1>Find the way out of the office</h1>
      <p>Ten locked doors, ten questions. You have <b>2 lives</b>. Lose them both and… somebody will show you the exit.</p>
      <button className="primary big" onClick={begin}>Enter the office</button>
      <small>Turn your sound on 🔊</small>
    </div>
  )
}

function End() {
  const phase = useGame((s) => s.phase)
  const score = useGame((s) => s.score)
  if (phase === 'gameover')
    return (
      <div className="overlay over fade">
        <div className="sprite dizzy" role="img" aria-label="Dizzy mascot" />
        <h1>You’re E PAM POMPED out of here</h1>
        <p>You answered {score} {score === 1 ? 'question' : 'questions'} correctly before the exit.</p>
        <button className="primary big" onClick={begin}>Try again</button>
      </div>
    )
  if (phase === 'victory')
    return (
      <div className="winpanel fade">
        <div className="sprite trophy" role="img" aria-label="Celebrating mascot" />
        <div>
          <h1>Congratulations! 🎉</h1>
          <p>You made it through all 10 doors. You are now an <b>EPAM employee</b>. Welcome to the team!</p>
          <button className="primary big" onClick={begin}>Play again</button>
        </div>
      </div>
    )
  return null
}

export default function App() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useGame.getState()
      if (s.phase === 'question') {
        const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code)
        const j = ['KeyA', 'KeyB', 'KeyC', 'KeyD'].indexOf(e.code)
        if (i >= 0) s.answer(i)
        else if (j >= 0) s.answer(j)
        else if (e.code === 'KeyR') s.repeat()
      } else if (s.phase === 'feedback' && (e.code === 'Enter' || e.code === 'Space') && (s.correct || s.lives > 0)) {
        e.preventDefault()
        s.next()
        if (document.pointerLockElement == null) document.querySelector('canvas')?.requestPointerLock?.()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <>
      <Experience />
      <Hud />
      <Toast />
      <Question />
      <Subtitles />
      <Title />
      <End />
    </>
  )
}
