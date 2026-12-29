// Draws the homepage lotus into site/partials/lotus.html. Run: node scripts/lotus.mjs
// Left traces carry customers in, right traces carry finished work out.
import { writeFileSync } from 'node:fs'
const CX = 600, CY = 360
const petals = [
  { a: -104, l: 236, w: 74, c: ['#2b2f7d', '#5b2f7f'], s: 'agents' },
  { a: 104, l: 236, w: 74, c: ['#f58a1f', '#f9b233'], s: 'agents' },
  { a: -60, l: 300, w: 84, c: ['#1f3f86', '#1d8fc4'], s: 'found' },
  { a: 60, l: 300, w: 84, c: ['#8f3a97', '#e0558f'], s: 'back' },
  { a: -30, l: 322, w: 90, c: ['#25327c', '#1a83bd'], s: 'found' },
  { a: 30, l: 322, w: 90, c: ['#5a2f86', '#b0479c'], s: 'back' },
  { a: 0, l: 344, w: 98, c: ['#4a2a78', '#23286b'], s: 'voice' },
]
const leaf = (l, w) => `M0 0C${-w * 1.3} ${-l * 0.3} ${-w * 1.05} ${-l * 0.72} 0 ${-l}C${w * 1.05} ${-l * 0.72} ${w * 1.3} ${-l * 0.3} 0 0Z`
// Circuit traces in fractions of the petal: [points], each ends in a node.
const veins = [
  [[0, 0.2], [0, 0.44], [0.12, 0.52], [0.12, 0.8]].map(([x, y]) => [x - 0.12, y]),
  [[-0.1, 0.22], [-0.3, 0.36], [-0.3, 0.62]],
  [[0.1, 0.22], [0.32, 0.38], [0.32, 0.56]],
  [[-0.18, 0.18], [-0.56, 0.4], [-0.56, 0.5]],
  [[0.18, 0.18], [0.58, 0.42]],
  [[0.06, 0.3], [0.16, 0.38], [0.16, 0.68]],
]
const n = (x) => Math.round(x * 10) / 10
const vein = (l, w) => veins.map((pts) => {
  const p = pts.map(([x, y]) => [n(x * w), n(-y * l)])
  const [ex, ey] = p.at(-1)
  return `<path d="M${p.map((q) => q.join(' ')).join('L')}"/><circle cx="${ex}" cy="${ey}" r="5"/>`
}).join('')
const rows = [50, 130, 210, 290, 370]
const meet = [176, 214, 252, 290, 328]
const trace = (y, t, i, right) => {
  const x = (v) => (right ? 1200 - v : v)
  const bend = 236 + [0, 44, 88, 88, 44][i]
  return `M${x(172)} ${y}H${x(bend)}L${x(bend + Math.abs(t - y))} ${t}H${CX}`
}
let out = `<svg class="lotus" viewBox="0 0 1200 470" aria-hidden="true" focusable="false">\n<defs>`
out += petals.map((p, i) => `<linearGradient id="p${i}" x1="0" y1="1" x2="0" y2="0"><stop stop-color="${p.c[0]}"/><stop offset="1" stop-color="${p.c[1]}"/></linearGradient>`).join('')
out += `<linearGradient id="tl" gradientUnits="userSpaceOnUse" x1="172" x2="600"><stop stop-color="#1d8fc4"/><stop offset="1" stop-color="#25327c"/></linearGradient><linearGradient id="tr" gradientUnits="userSpaceOnUse" x1="600" x2="1028"><stop stop-color="#b0479c"/><stop offset="1" stop-color="#f58a1f"/></linearGradient></defs>\n`
for (const right of [false, true]) {
  out += `<g class="traces" stroke="url(#${right ? 'tr' : 'tl'})">`
  rows.forEach((y, i) => {
    const d = trace(y, meet[i], i, right)
    out += `<path class="tr" pathLength="100" d="${d}"/><path class="pulse${right ? ' out' : ''}" style="--d:${n(i * 0.9 + (right ? 1.6 : 0))}s" pathLength="100" d="${d}"/><circle class="end" cx="${right ? 1028 : 172}" cy="${y}" r="6"/>`
  })
  out += `</g>\n`
}
petals.forEach((p, i) => {
  out += `<g class="petal" data-petal="${p.s}" style="--a:${p.a}deg;--i:${i}"><path class="skin" fill="url(#p${i})" d="${leaf(p.l, p.w)}"/><g class="vein">${vein(p.l, p.w)}</g></g>\n`
})
out += `<circle class="core" cx="${CX}" cy="${CY - 22}" r="13"/></svg>\n`
writeFileSync(new URL('../site/partials/lotus.html', import.meta.url), out)
