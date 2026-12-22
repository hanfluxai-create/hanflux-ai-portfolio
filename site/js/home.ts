import './site'
import { mountOrb } from './orb'
import { showSlots } from './booking'
import call from './call.json'

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!

/* ---- hero: the sample call ---- */
const orb = mountOrb($('[data-orb]'))
const hero = $('.hero')
const caption = $('[data-caption]')
const copy = $('.hero-copy')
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
  orb?.signal(level(t), k === 99 || cue?.who === 'agent')
  raf = requestAnimationFrame(frame)
}
const stop = () => {
  cancelAnimationFrame(raf)
  clearTimeout(holding)
  audio?.pause()
  orb?.signal(0, true)
  hero.classList.remove('on-call')
  copy.inert = false
  caption.hidden = true
  shown = -2
  label.textContent = 'Hear it again'
}
btn.addEventListener('click', async () => {
  if (hero.classList.contains('on-call')) return stop()
  if (!audio) {
    audio = new Audio('/media/sample-call.mp3')
    audio.addEventListener('ended', () => {
      cancelAnimationFrame(raf)
      orb?.signal(0, true)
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
  hero.classList.add('on-call')
  copy.inert = true
  caption.hidden = false
  label.textContent = 'End the call'
  // On a small screen the button sits below the fold of the stage; bring the call into view.
  const top = $('[data-orb]').getBoundingClientRect().top
  if (top < 0) $('[data-orb]').scrollIntoView({ block: 'start' })
  frame()
})

/* ---- voice tiles ---- */
const week = $('[data-seen]')
new IntersectionObserver(([e], o) => {
  if (e.isIntersecting) { week.classList.add('seen'); o.disconnect() }
}, { threshold: 0.6 }).observe(week)

const ctl = $<HTMLButtonElement>('[data-ctl]')
const ctlText = $('[data-ctl-text]')
const ctlOn = ctlText.textContent!
ctl.addEventListener('click', () => {
  const on = ctl.getAttribute('aria-checked') !== 'true'
  ctl.setAttribute('aria-checked', String(on))
  $('[data-ctl-orb]').classList.toggle('asleep', !on)
  ctlText.textContent = on ? ctlOn : 'The agent is off, and it stays off until you switch it back on.'
})

/* ---- sample chat ---- */
type Turn = { ask: string; reply: string; next?: Turn[] }
const more: Turn[] = [
  { ask: 'Do you see kids?', reply: 'Yes, from age 3. If it’s a first visit, we book a little extra time so nobody is rushed.' },
  { ask: 'Can I talk to a person?', reply: 'Of course. I’ve passed this chat to the front desk, so you won’t have to repeat yourself. They’ll reply here.' },
]
const START: Turn[] = [
  {
    ask: 'Can I come in on Saturday?',
    reply: 'Yes, we’re open from 9 to 1. I have 10:15 or 11:30 free. Which suits you?',
    next: [
      { ask: '10:15 please', reply: 'Done, Saturday at 10:15 is yours. Where should I email the confirmation?', next: more },
      { ask: '11:30 works', reply: 'Done, Saturday at 11:30 is yours. Where should I email the confirmation?', next: more },
    ],
  },
  ...more,
]
const log = $('[data-chat-log]')
const chips = $('[data-chat-chips]')
const bubble = (text: string, me = false) => {
  const p = Object.assign(document.createElement('p'), { className: me ? 'bub me' : 'bub', textContent: text })
  log.append(p)
  log.scrollTop = log.scrollHeight
  return p
}
const offer = (turns: Turn[], focus = false) => {
  const buttons = turns.map((turn) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: turn.ask })
    b.addEventListener('click', () => {
      chips.replaceChildren()
      bubble(turn.ask, true)
      const wait = bubble('')
      wait.innerHTML = '<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>'
      setTimeout(() => {
        wait.textContent = turn.reply
        log.scrollTop = log.scrollHeight
        offer(turn.next ?? turns.filter((x) => x !== turn), true)
      }, 1100)
    })
    return b
  })
  if (buttons.length) chips.replaceChildren(...buttons)
  else chips.replaceChildren(Object.assign(document.createElement('a'), { href: '/voice?mode=chat', textContent: 'Now try it with your own website' }))
  if (focus) (chips.firstElementChild as HTMLElement).focus({ preventScroll: true })
}
offer(START)
log.scrollTop = log.scrollHeight

/* ---- films: nothing is downloaded until someone presses play ---- */
document.querySelectorAll<HTMLButtonElement>('[data-video]').forEach((b) =>
  b.addEventListener('click', () => {
    const v = document.createElement('video')
    Object.assign(v, { src: b.dataset.video, poster: b.querySelector('img')!.src, controls: true, playsInline: true })
    v.setAttribute('aria-label', b.getAttribute('aria-label')!.replace('Play the film ', ''))
    const box = Object.assign(document.createElement('div'), { className: b.className })
    box.append(v)
    b.replaceWith(box)
    v.focus()
    void v.play()
  }),
)

/* ---- the drifting row of designs needs a second copy of itself to loop ---- */
const row = $('.reel-row')
row.append(...[...row.children].map((n) => n.cloneNode(true)))

/* ---- open times, fetched only when the booking section is close ---- */
new IntersectionObserver(([e], o) => {
  if (!e.isIntersecting) return
  o.disconnect()
  const slots = $('[data-slots]')
  showSlots(slots).catch(() => { slots.hidden = true }) // the button below still opens the full calendar
}, { rootMargin: '2600px' }).observe($('#book'))
