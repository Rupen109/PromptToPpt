// After a deploy: tell Bing (IndexNow) which website pages changed in this release (packages/validation/src/indexnow.ts).
// "Changed" = the live sitemap's <lastmod> is newer than the previous release's commit time. The sitemap's dates come from git
// (apps/web/scripts/gen-page-dates.mjs), so a page counts as changed exactly when a commit in this release touched it.
// Best effort: always exits 0 (the deploy has already succeeded; the sitemap still lists every page).
//   node scripts/indexnow-deploy.mjs <previous-release-sha> [--dry-run]
//   node scripts/indexnow-deploy.mjs --since 2026-12-10T00:00:00Z --dry-run
import { execFileSync } from 'node:child_process'
import { INDEXNOW_ENDPOINT, indexNowBody, sitemapChangedSince } from '../packages/validation/src/indexnow.ts'

const SITE = process.env.SITE_URL || 'https://slidesdone.app'
const args = process.argv.slice(2)
const dry = args.includes('--dry-run')
const sinceArg = args.includes('--since') ? args[args.indexOf('--since') + 1] : null
const before = args.find((a) => /^[0-9a-f]{7,40}$/.test(a))

function previousReleaseTime() {
  if (sinceArg) return new Date(sinceArg)
  // a manual run, or the first push of a branch, has no previous commit ("0000…"): nothing to compare with
  if (!before || /^0+$/.test(before)) return null
  try { return new Date(execFileSync('git', ['show', '-s', '--format=%cI', before], { encoding: 'utf8' }).trim()) } catch { return null }
}

async function main() {
  const since = previousReleaseTime()
  if (!since || Number.isNaN(since.getTime())) { console.log('indexnow: no previous release to compare with, nothing sent'); return }
  const xml = await (await fetch(`${SITE}/sitemap.xml`, { signal: AbortSignal.timeout(30_000) })).text()
  const changed = sitemapChangedSince(xml, since)
  const body = indexNowBody(SITE, changed)
  console.log(`indexnow: ${changed.length} page(s) changed since ${since.toISOString()}`)
  if (!body) return
  for (const u of body.urlList.slice(0, 20)) console.log(`  ${u}`)
  if (body.urlList.length > 20) console.log(`  … and ${body.urlList.length - 20} more`)
  if (dry) { console.log('indexnow: dry run, not sent'); return }
  const r = await fetch(INDEXNOW_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(body), signal: AbortSignal.timeout(30_000) })
  // 200 received, 202 received while the key is being checked; 403 key file not found, 422 wrong host, 429 too often
  console.log(`indexnow: ${r.status} ${r.status === 200 || r.status === 202 ? 'received' : await r.text().catch(() => '')}`)
}

main().catch((e) => console.log(`indexnow: not sent (${e.message})`))
