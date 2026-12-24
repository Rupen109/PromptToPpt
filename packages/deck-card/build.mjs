import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const here = (p) => fileURLToPath(new URL(p, import.meta.url))

/** zod brings its error texts in some 50 languages; nobody reads them in the card, and they were a quarter of the page. */
const englishOnly = {
  name: 'english-only',
  setup(b) { b.onLoad({ filter: /zod\/v4\/locales\/index\.(js|cjs)$/ }, () => ({ contents: "export { default as en } from './en.js'", loader: 'js' })) },
}

/** The card as ONE page with nothing to fetch but the pictures and fonts of the slides: the frame it runs in allows no script from anywhere else. */
export async function buildCard() {
  const out = await build({
    entryPoints: [here('./src/main.tsx')], bundle: true, write: false, minify: true, format: 'iife', platform: 'browser', target: ['es2022', 'safari16'], jsx: 'automatic',
    define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' }, legalComments: 'none', logLevel: 'error', plugins: [englishOnly],
  })
  // (a "</script" inside the code would end the page's script early)
  const code = out.outputFiles[0].text.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--')
  return `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Presentation</title></head><body><div id="card"></div><script>${code}</script></body></html>\n`
}
