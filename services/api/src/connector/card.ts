import { readFile } from 'node:fs/promises'
import type { McpServer } from '@modelcontextprotocol/server'
import { env } from '../env.ts'

/**
 * The preview card: a small page of ours (packages/deck-card) that the chat shows under an answer, where the app can (the "MCP Apps" extension; elsewhere the answer is just
 * text). It runs in the app's own closed frame, has no key of ours, and gets the slides by asking the app to call draw_presentation for it.
 */
export const CARD_URI = 'ui://slidesdone/presentation.html'
const CARD_TYPE = 'text/html;profile=mcp-app'

const origin = (url: string) => new URL(url).origin
/** everything a slide loads: pictures kept by us, template pictures, library photos, and its fonts. Nothing else may be reached from the card. */
const loadsFrom = () => [...new Set([origin(env.API_URL), origin(env.WEB_URL), 'https://images.unsplash.com', 'https://images.pexels.com', 'https://fonts.googleapis.com', 'https://fonts.gstatic.com'])]

/** The built page sits next to the bundle in the image (tsup.config.ts); in development and tests it is built on first use. */
async function build(): Promise<string> {
  if (!import.meta.url.endsWith('.ts')) return readFile(new URL('./deck-card.html', import.meta.url), 'utf8')
  const from = new URL('../../../../packages/deck-card/build.mjs', import.meta.url).href
  return ((await import(from)) as { buildCard: () => Promise<string> }).buildCard()
}
let page: Promise<string> | undefined
export const cardPage = () => (page ??= build().catch((e) => { page = undefined; throw e }))

export function registerCard(server: McpServer) {
  const _meta = { ui: { csp: { resourceDomains: loadsFrom() }, prefersBorder: false } }
  server.registerResource('Presentation preview', CARD_URI, { mimeType: CARD_TYPE, description: 'Shows the slides of a presentation', _meta },
    async () => ({ contents: [{ uri: CARD_URI, mimeType: CARD_TYPE, text: await cardPage(), _meta }] }))
}
