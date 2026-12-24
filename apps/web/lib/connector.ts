import { API_URL } from './env'

/** The address a person gives Claude: one place, so the page and the texts cannot disagree with the API (services/api/src/connector/sign-in.ts MCP_URL). */
export const CONNECTOR_URL = `${API_URL.replace(/\/$/, '')}/mcp`

/** Whether everybody can connect Claude now. While it is off, or only on for a few accounts, the site does not speak of it. */
export async function claudeIsOn(): Promise<boolean> {
  try {
    const r = await fetch(`${API_URL}/api/v1/flags/public`, { next: { revalidate: 300 } })
    return r.ok && ((await r.json()) as { data?: { connectApps?: boolean } }).data?.connectApps === true
  } catch { return false }
}
