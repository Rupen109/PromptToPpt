import { count, eq, max, sql } from 'drizzle-orm'
import { Hono } from 'hono'
import { deckLanguage } from '@prompttoppt/validation/languages'
import { db } from '../../db/index.ts'
import { uiTranslation } from '../../db/schema.ts'
import { audit, ipOf } from '../../lib/audit.ts'
import type { AppEnv } from '../../middleware/session.ts'

/**
 * Owner section: the website's cached translations (routes/i18n.ts keeps each sentence for every visitor). Mounted under /api/v1/admin/translations; auth + role + audit + rate limit
 * are applied by routes/admin.ts. Clearing a language means its sentences are translated afresh by the next visitor: the remedy for a wrong or unwanted translation.
 */
export const translationsRoutes = new Hono<AppEnv>()

translationsRoutes.get('/', async (c) => {
  const rows = await db.select({ lang: uiTranslation.lang, sentences: count(), lastAt: max(uiTranslation.createdAt) }).from(uiTranslation).groupBy(uiTranslation.lang).orderBy(sql`count(*) desc`)
  return c.json({ success: true, data: rows.map((r) => ({ ...r, name: deckLanguage(r.lang)?.name ?? r.lang })) })
})

/** `all`, or one language code */
translationsRoutes.delete('/:lang', async (c) => {
  const lang = c.req.param('lang')
  if (lang !== 'all' && !deckLanguage(lang)) return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Unknown language' } }, 404)
  const gone = await (lang === 'all' ? db.delete(uiTranslation) : db.delete(uiTranslation).where(eq(uiTranslation.lang, lang))).returning({ hash: uiTranslation.hash })
  await audit(c.get('session')!.user.id, 'translations.clear', { lang, sentences: gone.length }, ipOf(c.req.raw.headers))
  return c.json({ success: true, data: { cleared: gone.length } })
})
