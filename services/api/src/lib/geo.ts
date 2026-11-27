import { existsSync, readFileSync } from 'node:fs'
import { isIP } from 'node:net'
import { resolve } from 'node:path'
import { Reader, type CountryResponse } from 'maxmind'
import { env } from '../env.ts'

/**
 * The visitor's country from their IP address, looked up in a LOCAL copy of DB-IP's free country database (CC BY 4.0, https://db-ip.com):
 * no outside service is asked, so no visitor data leaves the server and a lookup costs microseconds. Used where no trusted edge header gives the
 * country (the live site has no CDN in front): pricing in ₹ (and so UPI) for India, $ elsewhere. The file comes from scripts/fetch-geoip.mjs
 * (image build, or `pnpm geoip:update` locally); without it every lookup answers null and the default currency is shown.
 */
let reader: Reader<CountryResponse> | null | undefined
function open(): Reader<CountryResponse> | null {
  if (reader !== undefined) return reader
  const file = env.GEOIP_DB_PATH ?? resolve(process.cwd(), 'data/dbip-country-lite.mmdb')
  try {
    reader = existsSync(file) ? new Reader<CountryResponse>(readFileSync(file)) : null
    if (!reader) console.warn(`[geo] no country database at ${file}: visitors see the default currency (run pnpm --filter @prompttoppt/api geoip:update)`)
  } catch (e) {
    console.error('[geo] the country database could not be read:', (e as Error).message)
    reader = null
  }
  return reader
}

/** ISO 3166 alpha-2 country of a public IP address, or null (private / unknown address, or no database). */
export function countryForIp(ip: string | null | undefined): string | null {
  if (!ip || !isIP(ip)) return null
  const db = open()
  if (!db) return null
  try {
    const code = db.get(ip)?.country?.iso_code
    return code && /^[A-Z]{2}$/.test(code) ? code : null
  } catch { return null }
}

/** for tests: forget the opened database */
export const resetGeo = () => { reader = undefined }
