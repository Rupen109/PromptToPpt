import { cimd } from '@better-auth/cimd'
import { fetchClientMetadataResource } from '@better-auth/cimd/node'
import { mcp } from '@better-auth/mcp'
import { jwt } from 'better-auth/plugins'
import { env } from '../env.ts'

/** The one address apps call, and the only thing their tokens are good for (a token made for anything else is refused there). */
export const MCP_URL = `${env.API_URL.replace(/\/$/, '')}/mcp`

/** What a person can allow. The names are shown to them in plain words on the website's Allow page (apps/web/app/(auth)/connect/allow). */
export const DECKS_READ = 'decks:read'
export const DECKS_WRITE = 'decks:write'

/**
 * Sign-in for other apps, on top of our own login: the app sends the person to our website, they log in as always (password, Google, Microsoft), press Allow,
 * and the app gets a token that works at MCP_URL only.
 *  · An app introduces itself by the https address of its own description (CIMD), which is fetched and checked; nobody can register an app here by hand.
 *  · No "openid", name or e-mail: an app learns nothing about the person except the decks it was allowed to see.
 *  · Access tokens are short; the app renews them itself. Whether the person still allows the app is checked on every call (access.ts).
 */
export const connectorSignIn = () => [
  jwt({ disableSettingJwtHeader: true }),
  mcp({
    loginPage: `${env.WEB_URL}/connect`,
    consentPage: `${env.WEB_URL}/connect/allow`,
    resource: MCP_URL,
    scopes: [DECKS_READ, DECKS_WRITE, 'offline_access'],
    accessTokenExpiresIn: 15 * 60,
    refreshTokenExpiresIn: 60 * 24 * 60 * 60,
  }),
  cimd({ fetchClientMetadataResource, metadataProfile: 'mcp-2026-07-28' }),
]
