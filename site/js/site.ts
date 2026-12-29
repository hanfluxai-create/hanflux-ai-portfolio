/* Everything every page shares: menu, booking links. */
import { bookOn } from './booking'

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)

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

document.querySelectorAll<HTMLElement>('[data-book]').forEach(bookOn)
