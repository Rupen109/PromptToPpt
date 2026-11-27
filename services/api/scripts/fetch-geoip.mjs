// Downloads DB-IP's free "IP to Country Lite" database (CC BY 4.0, https://db-ip.com) to the path given (default data/dbip-country-lite.mmdb).
// Used by the API image build (services/api/Dockerfile) and locally (pnpm --filter @prompttoppt/api geoip:update). The file is not kept in git.
// It tries this month's release, then last month's (a new month's file appears a day or two into the month). Fails loudly: a build without it would
// show every visitor the default currency.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { gunzipSync } from 'node:zlib'

const out = resolve(process.argv[2] ?? 'data/dbip-country-lite.mmdb')
const now = new Date()
const months = [0, 1].map((back) => { const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back, 1)); return d.toISOString().slice(0, 7) })
for (const m of months) {
  const url = `https://download.db-ip.com/free/dbip-country-lite-${m}.mmdb.gz`
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(60_000) })
    if (!res.ok) { console.log(`geoip: ${m} not available (${res.status})`); continue }
    const db = gunzipSync(Buffer.from(await res.arrayBuffer()))
    // an MMDB file ends with its metadata, marked by these bytes: a truncated or wrong download is refused
    if (db.length < 1_000_000 || db.lastIndexOf(Buffer.from([0xab, 0xcd, 0xef, ...Buffer.from('MaxMind.com')])) < 0) throw new Error(`downloaded file does not look like a country database (${db.length} bytes)`)
    mkdirSync(dirname(out), { recursive: true })
    writeFileSync(out, db)
    console.log(`geoip: ${m} → ${out} (${(db.length / 1024 / 1024).toFixed(1)} MB)`)
    process.exit(0)
  } catch (e) { console.log(`geoip: ${m} failed: ${e.message}`) }
}
console.error('geoip: could not download the country database')
process.exit(1)
