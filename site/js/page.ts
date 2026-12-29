/* Pieces shared by the homepage and the service pages: the agent examples and the open booking times. */
import './site'
import { showSlots } from './booking'

const jobs = document.querySelector<HTMLElement>('[data-jobs]')
if (jobs) {
  const tabs = [...jobs.querySelectorAll<HTMLButtonElement>('[role=tab]')]
  const panels = [...jobs.querySelectorAll<HTMLElement>('.job')]
  panels.forEach((p) => p.querySelectorAll('li').forEach((li, i) => li.style.setProperty('--n', String(i))))
  const pick = (k: number, focus = false) => {
    tabs.forEach((t, i) => { t.setAttribute('aria-selected', String(i === k)); t.tabIndex = i === k ? 0 : -1 })
    panels.forEach((p, i) => { p.classList.toggle('on', i === k); p.classList.toggle('run', i === k && focus) })
    if (focus) tabs[k].focus()
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(i, true))
    t.addEventListener('keydown', (e) => {
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
      if (step) pick((i + step + tabs.length) % tabs.length, true)
    })
  })
  pick(0)
}

/* Open times are fetched only when the booking section is close. */
const slots = document.querySelector<HTMLElement>('[data-slots]')
if (slots) {
  new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return
    o.disconnect()
    showSlots(slots).catch(() => { slots.hidden = true }) // the button below still opens the full calendar
  }, { rootMargin: '1200px' }).observe(slots.parentElement!)
}
