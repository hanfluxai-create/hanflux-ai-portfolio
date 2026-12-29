import './page'
import call from './call.json'

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!

/* ---- the sample call ---- */
const orb = $('[data-orb-call]')
const loud = (v: number) => orb.style.setProperty('--lv', v.toFixed(2))
const box = $('[data-callbox]')
const caption = $('[data-caption]')
const copy = $('[data-call-copy]')
const btn = $<HTMLButtonElement>('[data-call]')
const label = $('[data-call-label]')
let audio: HTMLAudioElement | null = null
let raf = 0
let holding = 0
let shown = -2

const level = (t: number) => parseInt(call.env[Math.min(call.env.length - 1, Math.floor(t * 30))], 36) / 35
const say = (small: string, words: string[]) => {
  const s = document.createElement('small')
  s.textContent = small
  caption.replaceChildren(s, ...words.flatMap((w) => [Object.assign(document.createElement('span'), { textContent: w }), ' ']))
}
const booked = () => {
  const card = Object.assign(document.createElement('div'), { className: 'booked' })
  const day = Object.assign(document.createElement('i'), { textContent: 'Thu' })
  const line = Object.assign(document.createElement('div'), { textContent: 'Booked for 4:30 PM' })
  const who = Object.assign(document.createElement('em'), { textContent: 'New patient, chipped tooth' })
  card.append(day, line, who)
  caption.replaceChildren(card)
}
const frame = () => {
  const t = audio!.currentTime
  let k = call.cues.findIndex((c) => t < c.end + 0.3)
  if (t < Number(call.cues[0].words[0][1]) - 0.25) k = -1
  if (t >= call.book - 0.05) k = 99
  if (k !== shown) {
    shown = k
    if (k === -1) say('9:04 PM', ['Ringing'])
    else if (k === 99) booked()
    else say(call.cues[k].who === 'agent' ? 'Hanflux' : 'Caller', call.cues[k].words.map((w) => String(w[0])))
  }
  if (k === -1) caption.querySelector('span')?.classList.add('said')
  const cue = call.cues[k]
  if (cue) caption.querySelectorAll('span').forEach((s, i) => s.classList.toggle('said', t >= Number(cue.words[i][1]) - 0.06))
  loud(level(t))
  raf = requestAnimationFrame(frame)
}
const stop = () => {
  cancelAnimationFrame(raf)
  clearTimeout(holding)
  audio?.pause()
  loud(0)
  box.classList.remove('on-call')
  copy.inert = false
  caption.hidden = true
  shown = -2
  label.textContent = 'Hear it again'
}
btn.addEventListener('click', async () => {
  if (box.classList.contains('on-call')) return stop()
  if (!audio) {
    audio = new Audio('/media/sample-call.mp3')
    audio.addEventListener('ended', () => {
      cancelAnimationFrame(raf)
      loud(0)
      holding = window.setTimeout(stop, 3500)
    })
  }
  audio.currentTime = 0
  try {
    await audio.play()
  } catch {
    label.textContent = 'The sample didn’t load. Try again'
    return
  }
  box.classList.add('on-call')
  copy.inert = true
  caption.hidden = false
  label.textContent = 'End the call'
  frame()
})
