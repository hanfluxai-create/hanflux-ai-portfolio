import './site'
import { inlineCal } from './booking'

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!

const cal = $('[data-cal]')
const mount = document.createElement('div')
cal.append(mount)
new IntersectionObserver(([e], o) => {
  if (!e.isIntersecting) return
  o.disconnect()
  inlineCal(mount, () => cal.classList.add('ready'))
}, { rootMargin: '400px' }).observe(cal)

const form = $<HTMLFormElement>('[data-msg]')
const out = $('[data-msg-out]')
const topic = form.elements.namedItem('topic') as HTMLSelectElement
const asked = new URLSearchParams(location.search).get('topic')
if (asked && [...topic.options].some((o) => o.value === asked)) topic.value = asked

const fail = (text: string) => {
  out.textContent = text
  out.classList.add('bad')
}
form.addEventListener('submit', async (e) => {
  e.preventDefault()
  out.textContent = ''
  out.classList.remove('bad')
  const bad = form.querySelector<HTMLInputElement>(':invalid')
  if (bad) {
    bad.focus()
    return fail(bad.name === 'email' && bad.value ? 'That email address looks incomplete. Check it and send again.' : `Add your ${bad.name} so we can reply.`)
  }
  const data = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, String(v).trim()]).filter(([, v]) => v))
  const send = form.querySelector('button')!
  send.disabled = true
  send.textContent = 'Sending'
  try {
    // The Factory's lead inbox, same origin: stores the message and emails it to us.
    const res = await fetch('/factory/api/lead/', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...data, source: 'contact page', _subject: `Hanflux contact: ${topic.selectedOptions[0].text}` }),
      signal: AbortSignal.timeout(20000),
    })
    const reply = await res.json()
    if (!res.ok || !reply.ok) throw new Error(String(res.status))
    const done = Object.assign(document.createElement('div'), { className: 'sent', tabIndex: -1 })
    done.append(
      Object.assign(document.createElement('h3'), { textContent: 'Your message is with us' }),
      Object.assign(document.createElement('p'), { textContent: `We'll reply to ${data.email}. If it's urgent, WhatsApp is quickest: +91 92346 60000.` }),
    )
    form.replaceWith(done)
    done.focus()
  } catch {
    send.disabled = false
    send.textContent = 'Send message'
    fail('The message didn’t go through. Try again, or email hanfluxai@gmail.com and we’ll pick it up there.')
  }
})
