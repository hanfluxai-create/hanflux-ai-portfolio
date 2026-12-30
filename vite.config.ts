import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

const root = import.meta.dirname
const PAGES = ['index', 'ai-agents', 'lead-reactivation', 'contact', 'investors', 'experience',
  'guides', 'guides/ai-receptionist-cost', 'guides/get-recommended-by-chatgpt', 'guides/ai-receptionist-vs-answering-service']
const STATIC = ['privacy', 'terms', 'acceptable-use', 'cookies', 'policies']

/** The questions on the page, repeated as structured data so the two can't drift apart. */
const faqData = (html: string) => {
  const mainEntity = [...html.matchAll(/<summary>(.*?)<\/summary><p>(.*?)<\/p>/g)].map(([, name, text]) => ({
    '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text },
  }))
  return `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity })}</script>`
}

/** The main site is plain HTML. `<!-- @header -->` style markers pull in site/partials/*.html,
 *  and the dev server answers /contact the way Vercel's cleanUrls does. */
function mainSite(): Plugin {
  return {
    name: 'main-site',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const [path, query] = (req.url ?? '').split('?')
        const name = path.slice(1)
        if (PAGES.includes(name) || STATIC.includes(name)) req.url = `${path}.html${query ? `?${query}` : ''}`
        next()
      })
    },
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        html.replace(/<!-- @([a-z-]+) -->/g, (_m, name: string) =>
          name === 'faq-data' ? faqData(html) : readFileSync(resolve(root, `site/partials/${name}.html`), 'utf8'),
        ),
    },
  }
}

// https://vite.dev/config/
// Vite 8 runs on Rolldown: build.rolldownOptions is canonical (rollupOptions is
// a deprecated alias). Splitting three / postprocessing / r3f / react into their
// own chunks clears the large-bundle warning and improves caching; lazy-loading
// the Scene (App.tsx) additionally makes three fetch on Canvas mount, not on boot.
export default defineConfig({
  appType: 'mpa',
  plugins: [react(), mainSite()],
  build: {
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      input: Object.fromEntries(PAGES.map((p) => [p, resolve(root, `${p}.html`)])),
      output: {
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]/, priority: 30 },
            {
              name: 'postprocessing',
              test: /(node_modules[\\/]postprocessing|@react-three[\\/]postprocessing)/,
              priority: 20,
            },
            { name: 'r3f', test: /@react-three[\\/](fiber|drei)/, priority: 10 },
            { name: 'react-vendor', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
})
