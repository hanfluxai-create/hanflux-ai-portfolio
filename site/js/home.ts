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

/* ---- the lotus opens once ---- */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const bloom = $<HTMLVideoElement>('[data-bloom]')
// The poster is the closed bud. No motion wanted, or refused (low power mode): show it open instead.
const openNow = () => { bloom.poster = '/img/lotus-bloom.webp'; bloom.load() }
if (calm) openNow()
else bloom.play().catch(openNow)

/* ---- the answer reads itself in ---- */
const vow = $('[data-read]')
if (!calm) {
  const words: HTMLElement[] = []
  const wrap = (node: Node) => {
    if (node.nodeType !== Node.TEXT_NODE) return [...node.childNodes].forEach(wrap)
    const parts = node.textContent!.split(/(\s+)/).filter(Boolean).map((w) => {
      if (!w.trim()) return w
      const s = Object.assign(document.createElement('span'), { textContent: w })
      words.push(s)
      return s
    })
    ;(node as Text).replaceWith(...parts)
  }
  wrap(vow)
  const read = () => {
    const { top, height } = vow.getBoundingClientRect()
    const at = (innerHeight * 0.86 - top) / (height + innerHeight * 0.28)
    words.forEach((w, i) => w.classList.toggle('lit', i / words.length < at))
  }
  addEventListener('scroll', read, { passive: true })
  addEventListener('resize', read)
  read()
}

/* ---- the four facts, one at a time ---- */
document.querySelectorAll('[data-facts]').forEach((dl, n) => {
  const rows = [...dl.children].map((row, i) => {
    const dt = row.querySelector('dt')!
    const dd = row.querySelector('dd')!
    dd.id = `fact-${n}-${i}`
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: dt.textContent })
    b.setAttribute('aria-controls', dd.id)
    dt.replaceChildren(b)
    b.addEventListener('click', () => show(i))
    return { b, dd }
  })
  const show = (k: number) => rows.forEach(({ b, dd }, i) => { b.setAttribute('aria-expanded', String(i === k)); dd.classList.toggle('on', i === k) })
  show(0)
})

/* ---- things that play when you reach them ---- */
const onSeen = (el: Element, run: () => void, threshold = 0.4) =>
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); run() } }, { threshold }).observe(el)
document.querySelectorAll('[data-seen]').forEach((el) => onSeen(el, () => el.classList.add('seen')))

/* ---- seven days with Dana ---- */
const days = [...document.querySelectorAll<HTMLElement>('[data-week] .days li')]
const thread = [...$('[data-thread]').children]
let next = 0
const day = (k: number) => {
  days.forEach((d, i) => { d.classList.toggle('on', i === k); d.querySelector('button')!.setAttribute('aria-pressed', String(i === k)) })
  // Dana's reply belongs to the last day
  thread.forEach((m, i) => { const wait = Math.min(i, days.length - 1) > k; m.classList.toggle('wait', wait); m.setAttribute('aria-hidden', String(wait)) })
}
days.forEach((d, i) => {
  const b = Object.assign(document.createElement('button'), { type: 'button' })
  b.setAttribute('aria-label', `Show ${d.querySelector('b')!.textContent}: ${d.querySelector('h3')!.textContent}`)
  b.addEventListener('click', () => { clearInterval(next); day(i) })
  d.append(b)
})
day(calm ? days.length - 1 : 0)
if (!calm) onSeen($('.phone-in'), () => {
  let k = 0
  next = window.setInterval(() => { day(++k); if (k === days.length - 1) clearInterval(next) }, 1900)
})
