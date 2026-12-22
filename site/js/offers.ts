/* Factory launch pricing. The same steps as the Factory's own page (data/config.js there):
   change both together. The banner and the Factory section update themselves by date. */
const STEPS = [
  { until: '2026-12-30T23:59:59+05:30', end: 'December 30', usd: '$555', inr: '₹40,000' },
  { until: '2027-01-15T23:59:59+05:30', end: 'January 15', usd: '$835', inr: '₹60,000' },
]
const REGULAR = { usd: '$1,110', inr: '₹80,000' }

export function applyOffers(now = Date.now()) {
  const inIndia = /^Asia\/(Kolkata|Calcutta)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone)
  const cur = inIndia ? 'inr' : 'usd'
  const step = STEPS.find((s) => now <= Date.parse(s.until))
  const set = (sel: string, text: string) => document.querySelectorAll<HTMLElement>(sel).forEach((el) => { el.textContent = text })
  set('[data-price]', (step ?? REGULAR)[cur])
  set('[data-price-was]', step ? REGULAR[cur] : '')
  set('[data-price-end]', step ? `, until ${step.end}` : '')
  set('[data-offer-ends]', step ? ` This price ends ${step.end}.` : '')
}
