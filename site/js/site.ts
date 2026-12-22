/* Everything every page shares: menu, news bar, offer prices, booking links. */
import { applyOffers } from './offers'
import { bookOn } from './booking'

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)

applyOffers()

const nav = $('[data-nav]')!
const burger = nav.querySelector<HTMLButtonElement>('.burger')!
const setMenu = (open: boolean) => {
  nav.classList.toggle('open', open)
  burger.setAttribute('aria-expanded', String(open))
  document.documentElement.style.overflow = open ? 'hidden' : ''
}
burger.addEventListener('click', () => {
  // The menu fills the screen below the header, so the header has to be at the very top first.
  if (nav.getBoundingClientRect().top > 0) scrollTo({ top: nav.offsetTop, behavior: 'instant' })
  setMenu(!nav.classList.contains('open'))
})
nav.addEventListener('click', (e) => { if ((e.target as Element).closest('nav a')) setMenu(false) })
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); burger.focus() }
})
matchMedia('(min-width: 821px)').addEventListener('change', () => setMenu(false))
const onScroll = () => nav.classList.toggle('stuck', scrollY > nav.offsetTop && scrollY > 8)
addEventListener('scroll', onScroll, { passive: true })
onScroll()
const here = location.pathname.replace(/\.html$/, '')
nav.querySelectorAll('nav a').forEach((a) => { if (a.getAttribute('href') === here) a.setAttribute('aria-current', 'page') })

const bar = $('[data-bar]')
if (bar && !bar.hidden) {
  const items = [...bar.querySelectorAll('li')]
  let i = 0, held = false
  items[0].classList.add('on')
  bar.querySelector('ul')!.classList.add('live')
  bar.addEventListener('pointerenter', () => { held = true })
  bar.addEventListener('pointerleave', () => { held = false })
  bar.addEventListener('focusin', () => { held = true })
  bar.addEventListener('focusout', () => { held = false })
  const timer = setInterval(() => {
    if (held || document.hidden || scrollY > 200) return
    const prev = items[i]
    prev.classList.replace('on', 'off')
    setTimeout(() => prev.classList.remove('off'), 500)
    i = (i + 1) % items.length
    items[i].classList.remove('off')
    items[i].classList.add('on')
  }, 6000)
  bar.querySelector('.bar-x')!.addEventListener('click', () => {
    clearInterval(timer)
    bar.hidden = true
    try { sessionStorage.setItem('hf-bar', '1') } catch { /* private mode */ }
  })
}

document.querySelectorAll<HTMLElement>('[data-book]').forEach(bookOn)
