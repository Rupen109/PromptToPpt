#!/usr/bin/env node
/**
 * Real photos for a Morph template, from Unsplash (owner, 2026-12-24: the new templates use Unsplash photos, not generated pictures).
 *
 *   node scripts/morph-photos.mjs search "solar panels field" [--orientation landscape|portrait|squarish] [--page 2]
 *        -> a contact sheet (path printed) of up to 12 photos with their ids: look at it, then choose
 *   node scripts/morph-photos.mjs get <templateId> <photoId> <name> <width>x<height> [--focus attention|entropy|centre|north|south|east|west] --alt "What the picture shows"
 *        -> apps/web/public/morph-templates/<name>.webp, and the photographer's credit in packages/theme/src/morph-templates/photo-credits/<templateId>.json
 *   node scripts/morph-photos.mjs drop <templateId> <name>       -> removes a picture that is no longer used, and its credit
 *
 * Follows the Unsplash API guidelines: the download event is triggered for every photo taken, and every photographer is credited (the credit file; the website shows it).
 * The key is read from services/api/.env and never printed.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
process.loadEnvFile(join(root, 'services', 'api', '.env'))
const KEY = process.env.UNSPLASH_ACCESS_KEY
if (!KEY) { console.error('UNSPLASH_ACCESS_KEY is not set in services/api/.env'); process.exit(1) }
const sd = readdirSync(join(root, 'node_modules', '.pnpm')).find((d) => d.startsWith('sharp@'))
const sharp = (await import(pathToFileURL(join(root, 'node_modules', '.pnpm', sd, 'node_modules', 'sharp', 'dist', 'index.mjs')).href)).default

const [cmd, ...rest] = process.argv.slice(2)
const flags = {}, args = []
for (let i = 0; i < rest.length; i++) rest[i].startsWith('--') ? (flags[rest[i].slice(2)] = rest[++i]) : args.push(rest[i])

const unsplash = async (path) => {
  const r = await fetch(path.startsWith('https://') ? path : `https://api.unsplash.com${path}`, { headers: { Authorization: `Client-ID ${KEY}`, 'Accept-Version': 'v1' }, signal: AbortSignal.timeout(20_000) })
  if (!r.ok) throw new Error(`Unsplash answered ${r.status}${r.status === 403 ? ' (hourly limit reached: wait, do not retry in a loop)' : ''}`)
  return r.json()
}
const bytes = async (url) => { const r = await fetch(url, { signal: AbortSignal.timeout(60_000) }); if (!r.ok) throw new Error(`photo answered ${r.status}`); return Buffer.from(await r.arrayBuffer()) }
const safe = (s, what) => { if (!/^[a-z0-9][a-z0-9-]*$/.test(s ?? '')) throw new Error(`${what} must be lower-case letters, digits and dashes`); return s }
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
const creditFile = (id) => join(root, 'packages', 'theme', 'src', 'morph-templates', 'photo-credits', `${id}.json`)
const readCredits = (id) => (existsSync(creditFile(id)) ? JSON.parse(readFileSync(creditFile(id), 'utf8')) : {})
const writeCredits = (id, c) => { mkdirSync(dirname(creditFile(id)), { recursive: true }); writeFileSync(creditFile(id), JSON.stringify(Object.fromEntries(Object.entries(c).sort(([a], [b]) => a.localeCompare(b))), null, 2) + '\n') }
const pictures = join(root, 'apps', 'web', 'public', 'morph-templates')

if (cmd === 'search') {
  const q = new URLSearchParams({ query: args.join(' '), per_page: '12', page: flags.page ?? '1', content_filter: 'high', ...(flags.orientation ? { orientation: flags.orientation } : {}) })
  const { results, total } = await unsplash(`/search/photos?${q}`)
  if (!results.length) { console.log('no photos: use plainer words'); process.exit(0) }
  const W = 480, H = 360, L = 44
  const tiles = await Promise.all(results.map(async (p, i) => {
    const img = await sharp(await bytes(`${p.urls.raw}&w=${W}&h=${H}&fit=max&fm=jpg&q=70`)).resize(W, H, { fit: 'contain', background: '#222' }).toBuffer()
    return [{ input: img, left: (i % 4) * W, top: Math.floor(i / 4) * (H + L) }, { input: Buffer.from(`<svg width="${W}" height="${L}"><rect width="100%" height="100%" fill="#fff"/><text x="10" y="29" font-family="Arial" font-size="22">${i + 1}. ${esc(p.id)}  ${p.width}x${p.height}</text></svg>`), left: (i % 4) * W, top: Math.floor(i / 4) * (H + L) + H }]
  }))
  const out = join(tmpdir(), 'morph-photos', `${args.join('-').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${flags.page ?? 1}.png`)
  mkdirSync(dirname(out), { recursive: true })
  await sharp({ create: { width: W * 4, height: Math.ceil(results.length / 4) * (H + L), channels: 3, background: '#fff' } }).composite(tiles.flat()).png().toFile(out)
  console.log(`${total} photos; contact sheet: ${out}`)
  results.forEach((p, i) => console.log(`${i + 1}. ${p.id}  ${p.width}x${p.height}  ${(p.alt_description ?? p.description ?? '').slice(0, 110)}  (${p.user.name})`))
} else if (cmd === 'get') {
  const [id, photoId, name, size] = args
  safe(id, 'the template id'); safe(name, 'the picture name')
  const [w, h] = (size ?? '').split('x').map(Number)
  if (!w || !h || w > 2400 || h > 2400) throw new Error('size: <width>x<height>, at most 2400')
  if (!flags.alt || flags.alt.length < 8) throw new Error('--alt "What the picture shows" is needed (it is also what a person sees when choosing pictures)')
  const p = await unsplash(`/photos/${encodeURIComponent(photoId)}`)
  await unsplash(p.links.download_location) // the download event Unsplash asks for
  const scaleTo = Math.min(p.width, Math.ceil(Math.max(w, h * (p.width / p.height)) * 1.1))
  const at = { attention: sharp.strategy.attention, entropy: sharp.strategy.entropy }[flags.focus ?? 'attention'] ?? flags.focus
  if (p.width < w || p.height < h) console.log(`note: the photo is ${p.width}x${p.height}, smaller than ${w}x${h}`)
  mkdirSync(pictures, { recursive: true })
  const info = await sharp(await bytes(`${p.urls.raw}&w=${scaleTo}&fm=jpg&q=90`)).resize(w, h, { fit: 'cover', position: at }).webp({ quality: 80 }).toFile(join(pictures, `${name}.webp`))
  const c = readCredits(id)
  c[`${name}.webp`] = { alt: flags.alt, name: p.user.name, profile: p.user.links.html, page: p.links.html }
  writeCredits(id, c)
  console.log(`${name}.webp ${info.width}x${info.height} ${Math.round(info.size / 1024)} KB, by ${p.user.name}`)
} else if (cmd === 'drop') {
  const [id, name] = args
  safe(id, 'the template id'); safe(name, 'the picture name')
  const c = readCredits(id)
  if (!c[`${name}.webp`]) throw new Error(`${name}.webp is not one of ${id}'s photos`)
  delete c[`${name}.webp`]; writeCredits(id, c); rmSync(join(pictures, `${name}.webp`), { force: true })
  console.log(`${name}.webp removed`)
} else { console.error('usage: morph-photos.mjs search|get|drop (see the top of the file)'); process.exit(1) }
