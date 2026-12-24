/**
 * Connecting another app (Claude, ChatGPT) to a SlidesDone account: the address work of the two pages under /connect.
 * The API sends the person here with the app's request in the query, signed (`sig`, over the names listed in `ba_param`), for 10 minutes.
 */
export type Query = Record<string, string | string[] | undefined>

const entries = (q: Query): [string, string][] => Object.entries(q).flatMap(([k, v]) => (Array.isArray(v) ? v : v === undefined ? [] : [v]).map((x): [string, string] => [k, x]))

/** added by the API for this one visit, never part of the app's own request */
const VISIT_ONLY = /^(sig|exp|ba_.*)$/

/**
 * The app's request again, for the API to answer now that the person has logged in. It is asked afresh (new signature, new 10 minutes) because logging in can take longer:
 * a sign-up waits for a confirmation e-mail. "Log in again" is left out: they just did, and asking twice would go round in circles.
 */
export function askAgainUrl(q: Query, apiUrl: string): string | null {
  const names = new Set(entries(q).filter(([k]) => k === 'ba_param').map(([, v]) => v))
  const out = new URLSearchParams()
  for (const [k, v] of entries(q)) if (names.has(k) && !VISIT_ONLY.test(k) && !(k === 'prompt' && v !== 'consent')) out.append(k, v)
  return out.get('client_id') ? `${apiUrl}/api/auth/oauth2/authorize?${out}` : null
}

/** This same page after logging in. An address on our own website, so the login page's own rule about where it may lead (safeRedirect) stays as strict as it is. */
export function afterLoginUrl(q: Query, siteUrl: string): string {
  const out = new URLSearchParams(entries(q).filter(([k]) => k !== 'ready'))
  out.set('ready', '1')
  return `${siteUrl}/connect?${out}`
}

/** What the API checks when the person answers: exactly the signed part of the address, nothing a link may have added. Null = this page was not opened by the API. */
export function signedRequest(q: Query): string | null {
  const all = entries(q)
  const names = new Set(all.filter(([k]) => k === 'ba_param').map(([, v]) => v))
  if (!names.size || !all.some(([k]) => k === 'sig')) return null
  return new URLSearchParams(all.filter(([k]) => k === 'sig' || k === 'ba_param' || names.has(k))).toString()
}

const LOCAL = new Set(['localhost', '127.0.0.1', '[::1]'])
/** Where the answer goes, in words a person can check: a website's name, or this computer. */
export function returnsTo(redirectUri: string | undefined): string | null {
  try {
    const u = new URL(redirectUri ?? '')
    if (LOCAL.has(u.hostname)) return 'an app on this computer'
    return u.protocol === 'https:' ? u.hostname : `an app on this device (${u.protocol.slice(0, -1)})`
  } catch { return null }
}

/** The website that vouches for the app: the id is the https address of the app's own description, so its host is the one thing an app cannot make up. */
export function vouchedBy(clientId: string | undefined): string | null {
  try { const u = new URL(clientId ?? ''); return u.protocol === 'https:' ? u.hostname : null } catch { return null }
}

/** What an app may do, in plain words. An app that asks for something we have no words for is never let through as if it were nothing (the Allow page refuses it). */
export const APP_MAY: Readonly<Record<string, string>> = {
  'decks:read': 'See your presentations: their titles, words, brand kits and links, and download them if your plan allows it',
  'decks:write': 'Create new presentations, change the ones you have, and share them with a link when you ask',
  offline_access: 'Stay connected until you disconnect it',
}

/** An app this person connected, as their "Connected apps" page shows it. */
export interface ConnectedApp { clientId: string; name: string; scopes: string[]; connectedAt: string; lastUsedAt: string | null }
