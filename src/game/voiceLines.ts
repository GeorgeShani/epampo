import { ALL_QUESTIONS } from './questions.ts'

export const VOICE_DESCRIPTION =
  'Speak in an incredulous tone, but with a hint of panic beginning to creep into your voice.'

export function formatForSpeech(text: string): string {
  return text
    .replace(/ASP\.NET/gi, 'A S P dot net')
    .replace(/\.NET/gi, 'dot net')
    .replace(/C#/g, 'C sharp')
    .replace(/C\+\+/g, 'C plus plus')
    .replace(/\bABAP\b/g, 'A B A P')
    .replace(/\bSQL\b/g, 'sequel')
    .replace(/\bPYPL\b/g, 'P Y P L')
    .replace(/\bEPAM\b/g, 'E PAM')
    .replace(/\bHTML\b/g, 'H T M L')
    .replace(/\bCSS\b/g, 'C S S')
    .replace(/\bPHP\b/g, 'P H P')
    .replace(/\bAWS\b/g, 'A W S')
    .replace(/\bPower BI\b/gi, 'Power B I')
}

export interface VoiceLine {
  id: string
  text: string
}

export const VICTORY_LINE = 'Congratulations! You made it through every door. You are now an EPAM employee. Welcome to the team!'
export const BOUNCER_LINE = "You're E PAM POMPED out of here"

export const WRONG_LINES: VoiceLine[] = [
  { id: 'wrong1', text: "Wait, that's wrong?! No, no, no, that can't be right! I only have one life left!" },
  { id: 'wrong2', text: 'Seriously?! That was wrong?! Oh no, oh no, something is coming down the hallway!' },
]
export const OK_LINES: VoiceLine[] = [
  { id: 'ok1', text: "Correct?! Wow, okay! I really didn't think that would work!" },
  { id: 'ok2', text: "You got it?! Unbelievable! Keep going, don't stop now!" },
]

export const LINES: VoiceLine[] = [
  ...ALL_QUESTIONS.map((q) => ({
    id: q.id,
    text: formatForSpeech(
      `${q.question} A, ${q.options[0]}. B, ${q.options[1]}. C, ${q.options[2]}. D, ${q.options[3]}.`,
    ),
  })),
  ...WRONG_LINES,
  ...OK_LINES,
  { id: 'bouncer', text: BOUNCER_LINE },
  { id: 'victory', text: 'Congratulations! You made it through every door. You are now an E PAM employee. Welcome to the team!' },
]
