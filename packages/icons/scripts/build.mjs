#!/usr/bin/env node
/**
 * Builds the icon and sticker catalogues and the picture files (docs/ICONS.md). Run again only to change a source version: the results are committed.
 *   pnpm --filter @prompttoppt/icons build:icons            (skips pictures already made)
 *   pnpm --filter @prompttoppt/icons build:icons -- --force (makes every picture again)
 *
 * Writes
 *   packages/icons/src/data/line.json      lucide (ISC): name -> [search words, drawing]; brand logos left out
 *   packages/icons/src/data/stickers.json  Fluent Emoji 3D (MIT): id, name, group, search words
 *   apps/web/public/icons3d/<id>-<look>.webp   3dicons v1 (CC0), 400 px, four looks, the subjects of src/three-d.ts
 *   apps/web/public/stickers/<id>.webp         Fluent Emoji 3D pictures, 256 px; default skin tone; no flags
 * Sources are pinned (a commit, a package version) so the same run gives the same files.
 */
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const here = dirname(fileURLToPath(import.meta.url))
const pkg = join(here, '..')
const root = join(pkg, '..', '..')
const force = process.argv.includes('--force')
const require = createRequire(import.meta.url)

const THREE_D_COMMIT = '8884d59e68a7bae0e0e2163af5b6c2ad992c01c8' // realvjy/3dicons develop, 2026-12-14
const FLUENT_COMMIT = '1ffb34c752ecf5d402f04cfb4b392c77f57c54bc' // microsoft/fluentui-emoji main, 2026-12-14
const LOOKS = ['color', 'clay', 'gradient', 'premium']

/** lucide's brand logos: trademarks, not icons (and lucide itself is retiring them) */
const LINE_BRANDS = new Set(['chrome', 'chromium', 'codepen', 'codesandbox', 'dribbble', 'facebook', 'figma', 'framer', 'github', 'gitlab', 'instagram', 'linkedin', 'pocket', 'slack', 'trello', 'twitch', 'twitter', 'youtube', 'rail-symbol'])
/** the only drawing parts a line icon may carry (the element schema allows the same list) */
const LINE_TAGS = new Set(['path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse'])
const LINE_ATTRS = new Set(['d', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'width', 'height', 'x1', 'y1', 'x2', 'y2', 'points'])

async function fetchOk(url, tries = 4) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url)
      if (r.ok) return r
      if (r.status === 404 || i >= tries) throw new Error(`${r.status} ${url}`)
    } catch (e) { if (i >= tries) throw e }
    await new Promise((res) => setTimeout(res, 500 * i))
  }
}
async function pool(items, n, fn) {
  let next = 0, done = 0
  await Promise.all(Array.from({ length: n }, async () => {
    while (next < items.length) { const it = items[next++]; await fn(it); if (++done % 100 === 0) console.log(`  ${done}/${items.length}`) }
  }))
}
const write = (file, data) => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, data) }

/* ---------- line icons ---------- */
function buildLine() {
  const dir = dirname(require.resolve('lucide-static/package.json'))
  const tags = JSON.parse(readFileSync(join(dir, 'tags.json'), 'utf8'))
  const nodes = JSON.parse(readFileSync(join(dir, 'icon-nodes.json'), 'utf8'))
  const out = {}
  for (const name of Object.keys(nodes).sort()) {
    if (LINE_BRANDS.has(name)) continue
    const draw = []
    for (const [tag, attrs] of nodes[name]) {
      if (!LINE_TAGS.has(tag)) throw new Error(`line icon ${name}: unexpected part ${tag}`)
      const a = {}
      for (const [k, v] of Object.entries(attrs)) if (LINE_ATTRS.has(k)) a[k] = /^-?\d+(\.\d+)?$/.test(String(v)) ? Number(v) : String(v)
      draw.push([tag, a])
    }
    out[name] = [tags[name] ?? [], draw]
  }
  write(join(pkg, 'src/data/line.json'), JSON.stringify(out))
  console.log(`line icons: ${Object.keys(out).length}`)
}

/* ---------- 3D icons ---------- */
async function build3d() {
  const src = readFileSync(join(pkg, 'src/three-d.ts'), 'utf8')
  const ids = [...src.matchAll(/^\s*t\('([a-z0-9-]+)'/gm)].map((m) => m[1])
  const outDir = join(root, 'apps/web/public/icons3d')
  // each subject's own metadata names its picture files (a few differ from the subject id: crown is "crow-…")
  const urls = new Map()
  await pool(ids, 8, async (id) => {
    const md = await (await fetchOk(`https://raw.githubusercontent.com/realvjy/3dicons/${THREE_D_COMMIT}/content/3dicons-meta/${id}.md`)).text()
    for (const look of LOOKS) { const m = md.match(new RegExp(`^${look}:\\s*(https://3dicons\\.sgp1\\.cdn\\.digitaloceanspaces\\.com/\\S+\\.png)\\s*$`, 'm')); if (!m) throw new Error(`3D ${id}: no ${look} picture in its metadata`); urls.set(`${id}-${look}`, m[1]) }
  })
  const jobs = ids.flatMap((id) => LOOKS.map((look) => ({ id, look })))
  await pool(jobs, 8, async ({ id, look }) => {
    const file = join(outDir, `${id}-${look}.webp`)
    if (!force && existsSync(file)) return
    const buf = Buffer.from(await (await fetchOk(urls.get(`${id}-${look}`))).arrayBuffer())
    write(file, await sharp(buf).resize(400, 400, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 84, alphaQuality: 90, effort: 6 }).toBuffer())
  })
  write(join(outDir, 'LICENSE.txt'), `3D icons: 3dicons v1 by Vijay Verma (https://3dicons.co, https://github.com/realvjy/3dicons at ${THREE_D_COMMIT}).\nReleased under CC0 1.0 Universal (public domain dedication): free for personal and commercial use, no attribution required.\nResized and converted to WebP for SlidesDone.\n`)
  console.log(`3D icons: ${ids.length} subjects x ${LOOKS.length} looks`)
}

/* ---------- stickers ---------- */
const slug = (s) => s.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
async function buildStickers() {
  const tree = await (await fetchOk(`https://api.github.com/repos/microsoft/fluentui-emoji/git/trees/${FLUENT_COMMIT}?recursive=1`)).json()
  if (tree.truncated) throw new Error('the Fluent Emoji tree came back truncated')
  const paths = tree.tree.map((x) => x.path)
  const pictures = new Map() // folder -> its 3D picture (default skin tone where there are skin tones)
  for (const p of paths) {
    const m = p.match(/^assets\/([^/]+)\/(?:Default\/)?3D\/[^/]+\.png$/)
    if (m) pictures.set(m[1], p)
  }
  const raw = (p) => `https://raw.githubusercontent.com/microsoft/fluentui-emoji/${FLUENT_COMMIT}/${p.split('/').map(encodeURIComponent).join('/')}`
  const list = []
  await pool([...pictures.keys()].sort(), 12, async (folder) => {
    const meta = await (await fetchOk(raw(`assets/${folder}/metadata.json`))).json()
    if (meta.group === 'Flags') return
    list.push({ id: slug(folder), name: meta.cldr ?? folder.toLowerCase(), group: meta.group, glyph: meta.glyph, words: [...new Set([...(meta.keywords ?? []), ...(meta.mappedToEmoticons ?? [])].map((w) => String(w).toLowerCase()).filter((w) => /^[a-z][a-z' -]*$/.test(w)))] /* plain words only: the metadata also carries file codes ("1f4ea_mailbox…") */, picture: pictures.get(folder) })
  })
  list.sort((a, b) => a.id.localeCompare(b.id))
  const outDir = join(root, 'apps/web/public/stickers')
  await pool(list, 12, async (s) => {
    const file = join(outDir, `${s.id}.webp`)
    if (!force && existsSync(file)) return
    const buf = Buffer.from(await (await fetchOk(raw(s.picture))).arrayBuffer())
    write(file, await sharp(buf).resize(256, 256, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 84, alphaQuality: 90, effort: 6 }).toBuffer())
  })
  const licence = (await (await fetchOk(raw('LICENSE'))).text())
  write(join(outDir, 'LICENSE.txt'), `Stickers: Fluent Emoji by Microsoft (https://github.com/microsoft/fluentui-emoji at ${FLUENT_COMMIT}), 3D pictures, resized and converted to WebP for SlidesDone.\n\n${licence}`)
  write(join(pkg, 'src/data/stickers.json'), JSON.stringify(list.map(({ picture: _p, ...s }) => s)))
  console.log(`stickers: ${list.length}`)
}

buildLine()
await build3d()
await buildStickers()
