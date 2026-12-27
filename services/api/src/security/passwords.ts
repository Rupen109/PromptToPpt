import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { env } from '../env.ts'

/** Share-link passwords: scrypt with a per-link salt, constant-time compare. (Account passwords are handled by Better Auth.) */
export function hashSharePassword(pw: string): string {
  const salt = randomBytes(16)
  return `${salt.toString('hex')}:${scryptSync(pw, salt, 32, { N: 16384 }).toString('hex')}`
}
export function verifySharePassword(pw: string, stored: string): boolean {
  const [saltHex, hashHex] = stored.split(':')
  if (!saltHex || !hashHex) return false
  const want = Buffer.from(hashHex, 'hex')
  const got = scryptSync(pw, Buffer.from(saltHex, 'hex'), want.length, { N: 16384 })
  return got.length === want.length && timingSafeEqual(got, want)
}

const ACCESS_TTL_MS = 12 * 3600_000
const sign = (token: string, exp: number, viewerId: string, passwordHash: string | null) => createHmac('sha256', env.AUTH_SECRET).update(`share|${token}|${exp}|${viewerId}|${passwordHash?.slice(0, 32) ?? ''}`).digest('base64url')
/**
 * A short-lived proof of what a visitor gave at the door of a shared link: the right password, and who they said they are (`viewerId`, '' when nobody asked). It dies when the password changes
 * (the hash is part of the signature).
 */
export const issueShareAccess = (token: string, passwordHash: string | null, viewerId = '', now = Date.now()) => { const exp = now + ACCESS_TTL_MS; return `${exp}.${viewerId}.${sign(token, exp, viewerId, passwordHash)}` }
export function readShareAccess(proof: string | undefined, token: string, passwordHash: string | null, now = Date.now()): { viewerId: string } | null {
  const [expS, viewerId, mac, more] = (proof ?? '').split('.')
  const exp = Number(expS)
  if (!expS || viewerId === undefined || !mac || more !== undefined || !Number.isFinite(exp) || exp < now) return null
  const want = Buffer.from(sign(token, exp, viewerId, passwordHash)), got = Buffer.from(mac)
  return want.length === got.length && timingSafeEqual(want, got) ? { viewerId } : null
}
