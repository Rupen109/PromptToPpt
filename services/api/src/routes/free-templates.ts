import { Hono, type Context } from 'hono'
import { CATEGORIES } from '@prompttoppt/theme'
import { env } from '../env.ts'
import { downloadName, freeDownloadDesigns, freeTemplateFile, PPTX_MIME } from '../export/free-template.ts'
import { logEvent } from '../lib/log.ts'
import { clientIp, rateLimit } from '../middleware/rate-limit.ts'
import type { AppEnv } from '../middleware/session.ts'

/**
 * FREE DOWNLOAD templates: public, no login. Mounted at /api/v1/free-templates.
 *   GET /             the templates anyone may download (id, name, category, fonts, download URL)
 *   GET /:id/download the .pptx (designs flagged `freeDownload` only; anything else 404)
 * Downloads are limited per client address (TRUSTED_PROXY_HOPS decides which address that is): generous for people, a wall for scrapers.
 */
export const freeTemplates = new Hono<AppEnv>()

export const DOWNLOADS_PER_HOUR = 30
const LIMIT_MESSAGE = `You have downloaded ${DOWNLOADS_PER_HOUR} templates in the last hour, which is our limit per connection. Please try again later.`
const downloadLimit = rateLimit({ windowMs: 60 * 60_000, max: DOWNLOADS_PER_HOUR, message: LIMIT_MESSAGE, key: (c) => `free-template-download:${clientIp(c)}` })

const ID = /^[a-z0-9-]{3,80}$/
const site = () => env.WEB_URL.replace(/\/+$/, '')
/** a person who clicked the link in a browser gets a short page, a script gets JSON */
const wantsPage = (c: Context) => /text\/html/i.test(c.req.header('accept') ?? '')
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`)
function refusal(c: Context, status: 404 | 429 | 500, code: string, message: string) {
  if (!wantsPage(c)) return c.json({ success: false, error: { code, message } }, status)
  const back = `${site()}/free-ppt-templates`
  // no script, nothing from the request echoed: a fixed message and a link back to the templates
  c.header('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'")
  return c.html(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>SlidesDone free templates</title></head><body style="font-family:system-ui,sans-serif;max-width:560px;margin:15vh auto;padding:0 20px;line-height:1.5;color:#0f172a"><h1 style="font-size:1.4rem">${status === 429 ? 'Please wait a little' : status === 404 ? 'Template not found' : 'Download failed'}</h1><p>${escapeHtml(message)}</p><p><a href="${escapeHtml(back)}">Back to the free PowerPoint templates</a></p></body></html>`, status)
}

freeTemplates.get('/', (c) => {
  const data = freeDownloadDesigns().map((d) => ({
    id: d.id, name: d.name, category: d.category, categoryName: CATEGORIES.find((x) => x.id === d.category)?.name ?? d.category, tagline: d.tagline,
    fonts: { heading: d.theme.fonts.heading, body: d.theme.fonts.body }, mode: d.look.mode, added: d.added,
    downloadUrl: `${env.API_URL.replace(/\/+$/, '')}/api/v1/free-templates/${d.id}/download`, page: `${site()}/templates/${d.id}`,
  }))
  c.header('Cache-Control', 'public, max-age=3600')
  return c.json({ success: true, data })
})

freeTemplates.get('/:id/download', async (c) => {
  // the shared limiter, run by hand so a person in a browser gets a readable page instead of JSON when it says no
  let allowed = false
  await downloadLimit(c, async () => { allowed = true })
  if (!allowed) return refusal(c, 429, 'RATE_LIMITED', LIMIT_MESSAGE)

  const id = c.req.param('id')
  if (!ID.test(id)) return refusal(c, 404, 'NOT_FOUND', 'That template is not available as a free download.')
  try {
    const out = await freeTemplateFile(id)
    if (!out) return refusal(c, 404, 'NOT_FOUND', 'That template is not available as a free download.')
    // the download count: which template and whether it came from storage. No address, no person: nothing personal is recorded
    logEvent('info', 'free_template_download', { designId: out.design.id, cached: out.cached, bytes: out.file.length })
    const name = downloadName(out.design)
    return c.body(new Uint8Array(out.file), 200, {
      'Content-Type': PPTX_MIME,
      'Content-Disposition': `attachment; filename="${name}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      'Content-Length': String(out.file.length),
      // never stored by a proxy (every download is counted), and the file itself is not a search result: the page is
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    })
  } catch (e) {
    logEvent('error', 'free_template_download_failed', { designId: id, error: String((e as Error).message).slice(0, 300) })
    return refusal(c, 500, 'DOWNLOAD_FAILED', 'The file could not be made just now. Please try again in a minute.')
  }
})
