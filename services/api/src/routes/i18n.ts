import { and, eq, inArray } from 'drizzle-orm'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { z } from 'zod'
import { deckLanguage } from '@prompttoppt/validation/languages'
import { aiConfigured } from '../ai/gateway.ts'
import { db } from '../db/index.ts'
import { uiTranslation } from '../db/schema.ts'
import { freeToolsOverBudget } from '../free-tools/limits.ts'
import { hashOf, queueTranslation } from '../i18n/queue.ts'
import { isPersonal } from '../i18n/rules.ts'
import { zValidator } from '../lib/validate.ts'
import { rateLimit } from '../middleware/rate-limit.ts'
import type { AppEnv } from '../middleware/session.ts'

/**
 * The website's own text in the visitor's language. Public, no login. The main pages' sentences come with the website, already translated (apps/web
 * public/i18n, made by scripts/site-catalogue.ts); this service is for the rest: new articles, a sentence changed since. The page sends those, and each is answered AT ONCE from the
 * table `ui_translation`, or named as pending while the model translates it behind the request (i18n/queue.ts), once, for everyone. No third-party script. The sentences are shown as plain text (never as HTML).
 *
 * The table is shared by every visitor and anyone may write to it, so:
 *  - each sentence is translated in a model call of its own. A crafted sentence can only steer its OWN translation, which no real page shows; batched, it could rewrite the
 *    translations of the real sentences sent beside it, for everyone.
 *  - a translation that brings in a web address or e-mail address its source does not have is not trusted: the sentence stays as written.
 *  - a sentence that holds an e-mail address is someone's data, not the site's copy: it is never sent to the model nor kept (the page also marks such places translate="no").
 *  - the owner can clear a language (or all) from the dashboard (routes/admin.ts), and it is translated afresh.
 */
export const i18n = new Hono<AppEnv>()

export const LIMITS = { strings: 60, chars: 1500, total: 12_000 } as const // (60 = the page's own chunk, site-translate.ts; each new sentence is a model call)
const body = z.object({
  lang: z.string().trim().min(2).max(12).refine((l) => l !== 'en' && !!deckLanguage(l), 'That language is not offered'),
  strings: z.array(z.string().min(1).max(LIMITS.chars)).min(1).max(LIMITS.strings),
}).refine((b) => b.strings.reduce((n, s) => n + s.length, 0) <= LIMITS.total, 'That is too much text for one request')

i18n.post(
  '/translate',
  rateLimit({ windowMs: 60_000, max: 90, message: 'Translating too fast. Please wait a moment.' }),
  bodyLimit({ maxSize: 96 * 1024, onError: (c) => c.json({ success: false, error: { code: 'TOO_LARGE', message: 'That is too much text for one request.' } }, 413) }),
  zValidator('json', body),
  async (c) => {
    const { lang, strings } = c.req.valid('json')
    const wanted = [...new Set(strings)]
    const hashes = wanted.map(hashOf)
    const have = await db.select({ hash: uiTranslation.hash, text: uiTranslation.text }).from(uiTranslation).where(and(eq(uiTranslation.lang, lang), inArray(uiTranslation.hash, hashes)))
    const known = new Map(have.map((r) => [r.hash, r.text]))
    const pending = wanted.filter((s) => !known.has(hashOf(s)) && !isPersonal(s))
    // the model is asked only for what is not in the table, and only while the public AI budget has room (the same guard as the free tools)
    const canAsk = pending.length > 0 && aiConfigured && !(await freeToolsOverBudget())
    const name = deckLanguage(lang)?.name ?? lang
    const coming = new Set(canAsk ? pending.filter((s) => queueTranslation(lang, name, s)) : [])
    return c.json({ success: true, data: {
      /** aligned with the request: the translation, or the original sentence where there is none yet (the page leaves it as written) */
      t: strings.map((s) => known.get(hashOf(s)) ?? s),
      /** the places in `strings` that are being translated now: worth asking again in a moment */
      pending: strings.flatMap((s, i) => (coming.has(s) ? [i] : [])),
      /** some sentence has no translation yet (being made, or not possible right now) */
      partial: pending.length > 0,
    } })
  },
)
