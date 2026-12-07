import { execSync } from 'node:child_process'
import { WEB, PASSWORD, expect, launch, suite, uniqueEmail } from '../lib.mjs'

/**
 * A blog article's call to action tags the sign-up (`/signup?from=blog-<slug>`); the tag is kept on the new account, only in our own shape.
 * Also the article's structured data (a named author is a Person) and the on-page contents list. Uses a throwaway published article.
 */
const ROOT = new URL('../..', import.meta.url).pathname
const qa = (...args) => execSync(`pnpm --filter @prompttoppt/api exec tsx --env-file-if-exists=.env scripts/qa-blog-attribution.ts ${args.map((a) => JSON.stringify(a)).join(' ')}`, { cwd: ROOT, stdio: 'pipe' }).toString().trim().split('\n').pop()

export default async function () {
  const s = suite('142-blog-attribution')
  const b = await launch()
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } })
  const p = await ctx.newPage()
  const slug = `qa-attribution-${Date.now()}`
  const emails = []
  try {
    qa('post-add', slug, 'Test Person')

    await s.check('the article page: named author in the structured data, a contents list, and a sign-up link carrying the article', p, async () => {
      // the page is cached for a minute: the new article may need a moment
      let ok = false
      for (let i = 0; i < 20 && !ok; i++) { const r = await p.goto(`${WEB}/blog/${slug}`, { waitUntil: 'networkidle' }); ok = r?.status() === 200; if (!ok) await p.waitForTimeout(3000) }
      expect(ok, 'the article never appeared')
      const lds = await p.locator('script[type="application/ld+json"]').allInnerTexts()
      const art = lds.flatMap((t) => { const d = JSON.parse(t); return Array.isArray(d) ? d : [d] }).find((d) => d['@type'] === 'Article')
      expect(art?.author?.['@type'] === 'Person' && art.author.name === 'Test Person', `author: ${JSON.stringify(art?.author)}`)
      expect(art.publisher?.logo?.url && art.image?.length === 1 && art.inLanguage === 'en' && art.wordCount > 5, `article data: ${JSON.stringify(art).slice(0, 300)}`)
      expect(await p.getByRole('navigation', { name: 'On this page' }).isVisible(), 'no contents list')
      expect((await p.locator('a', { hasText: 'Start free' }).first().getAttribute('href')) === `/signup?from=blog-${slug}`, 'the call to action does not carry the article')
    })

    await s.check('signing up from the article keeps the tag; a tampered tag is dropped', p, async () => {
      for (const [from, expected] of [[`blog-${slug}`, `blog-${slug}`], ['https://evil.example/x', 'null']]) {
        const email = uniqueEmail('attr'); emails.push(email)
        await p.goto(`${WEB}/signup?from=${encodeURIComponent(from)}`, { waitUntil: 'networkidle' })
        await p.locator('input[name=name]').fill('Attr Tester')
        await p.locator('input[name=email]').fill(email)
        await p.locator('input[name=password]').fill(PASSWORD)
        await p.getByRole('button', { name: 'Sign up free' }).click()
        await p.getByRole('heading', { name: 'Check your email' }).waitFor({ timeout: 20000 })
        const got = qa('source', email)
        expect(got === expected, `from=${from} → stored ${got}, wanted ${expected}`)
      }
    })

    await s.check('the sign-up page without a tag stores none', p, async () => {
      const email = uniqueEmail('attr'); emails.push(email)
      await p.goto(`${WEB}/signup`, { waitUntil: 'networkidle' })
      await p.locator('input[name=name]').fill('Attr Tester')
      await p.locator('input[name=email]').fill(email)
      await p.locator('input[name=password]').fill(PASSWORD)
      await p.getByRole('button', { name: 'Sign up free' }).click()
      await p.getByRole('heading', { name: 'Check your email' }).waitFor({ timeout: 20000 })
      expect(qa('source', email) === 'null', 'a source was stored with no tag')
    })
  } finally {
    try { qa('post-del', slug) } catch {}
    for (const e of emails) { try { qa('user-del', e) } catch {} }
    await b.close()
  }
  return s.done()
}
