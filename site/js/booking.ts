/* Booking. Open times come straight from Cal.com's public slots API; Cal's own window
   only loads when somebody actually wants to book. */
import { CONTACT } from '../../src/act2/contact'
import { ensureCal } from '../../src/act2/cal'

const { namespace, link, url } = CONTACT.cal
const [username, eventTypeSlug] = link.split('/')
const ns = () => { ensureCal(); return window.Cal!.ns[namespace] }
// Without a theme Cal follows the visitor's device, which puts a black calendar on our white page.
const look = { layout: 'month_view', useSlotsViewOnSmallScreen: 'true', theme: 'light' }

/** Open Cal's window over the page, on a chosen time if there is one. */
export function openCal(slot?: string) {
  const config: Record<string, string> = { ...look }
  if (slot) Object.assign(config, { slot, date: slot.slice(0, 10), month: slot.slice(0, 7) })
  ns()('modal', { calLink: link, config })
}

export function bookOn(el: HTMLElement) {
  el.addEventListener('pointerenter', ensureCal, { once: true })
  el.addEventListener('focus', ensureCal, { once: true })
  el.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    openCal(el.dataset.slot)
  })
}

/** The calendar inside the page, for /contact. */
export function inlineCal(host: HTMLElement, onReady: () => void) {
  const cal = ns()
  cal('on', { action: 'linkReady', callback: onReady })
  cal('inline', { elementOrSelector: host, calLink: link, config: look })
}

type Slots = { data?: Record<string, { start: string }[]> }

/** Fill `host` with the next three days that have openings while the visitor is awake.
    Rejects if there are none or anything goes wrong, so the caller can put the space away. */
export async function showSlots(host: HTMLElement) {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10)
  const q = new URLSearchParams({ username, eventTypeSlug, start: day(0), end: day(9), timeZone })
  const res = await fetch(`https://api.cal.com/v2/slots?${q}`, { headers: { 'cal-api-version': '2024-09-04' }, signal: AbortSignal.timeout(8000) })
  if (!res.ok) throw new Error(`Cal ${res.status}`)
  const { data = {} } = (await res.json()) as Slots
  const soonest = Date.now() + 2 * 36e5
  const awake = (s: string) => { const h = new Date(s).getHours(); return h >= 7 && h < 22 }
  const days = Object.values(data)
    .map((list) => list.map((s) => s.start).filter((s) => Date.parse(s) > soonest && awake(s)))
    .filter((list) => list.length)
    .slice(0, 3)
  if (!days.length) throw new Error('nothing open')
  const fmtDay = new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' })
  const fmtTime = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' })
  host.replaceChildren(
    ...days.map((list) => {
      const col = document.createElement('div')
      const h = document.createElement('h3')
      h.textContent = fmtDay.format(new Date(list[0]))
      const ul = document.createElement('ul')
      // Three times spread across the day read better than three quarter-hours in a row.
      const picks = [...new Set([0.12, 0.5, 0.85].map((f) => list[Math.floor((list.length - 1) * f)]))]
      for (const start of picks) {
        const a = document.createElement('a')
        a.textContent = fmtTime.format(new Date(start))
        a.href = `${url}?date=${start.slice(0, 10)}&slot=${encodeURIComponent(start)}`
        a.target = '_blank'
        a.rel = 'noopener'
        a.dataset.slot = start
        bookOn(a)
        const li = document.createElement('li')
        li.append(a)
        ul.append(li)
      }
      col.append(h, ul)
      return col
    }),
    Object.assign(document.createElement('p'), { className: 'note', textContent: `Open right now, in your time (${timeZone.split('/').pop()!.replace(/_/g, ' ').replace('Calcutta', 'Kolkata')}).` }),
  )
}
