import { IS_PUBLIC_SITE, SITE_URL } from '@/lib/env'
import { AI_CRAWLERS, AI_POLICY_LINES, CONTENT_SIGNAL } from '@/lib/ai-policy'

/**
 * /robots.txt, written by hand (not app/robots.ts) because Next's robots helper cannot write the Content-Signal line.
 *
 * AI policy, the owner's decision of 2026-12-10 (SEO audit #25): search engines AND AI companies are welcome on the public pages, for search, for answers (ai-input) and for
 * training models (ai-train), so assistants learn what SlidesDone is. This covers the public website only: customers' decks sit behind sign-in and are never used to train
 * AI (privacy page). Content-Signal is Cloudflare's robots.txt extension (contentsignals.org): it states a preference, it does not block anything.
 *
 * Each named crawler gets its own group because a named group does not inherit the "*" rules. /_next/static is NOT blocked: Google needs our scripts and styles to render.
 * To keep a crawler out later, give its group `Disallow: /`.
 */
const PRIVATE = ['/api/', '/login', '/signup', '/forgot-password', '/reset-password', '/connect', '/editor/']

const group = (agents: string[]) => [...agents.map((a) => `User-agent: ${a}`), `Content-Signal: ${CONTENT_SIGNAL}`, 'Allow: /', ...PRIVATE.map((p) => `Disallow: ${p}`)].join('\n')

export function GET() {
  // QA and every other non-public build: no crawler anywhere (it would list a test site and its test content)
  const body = IS_PUBLIC_SITE
    ? `${AI_POLICY_LINES.map((l) => `# ${l}`).join('\n')}
# Content signals (contentsignals.org): search = build a search index and show links; ai-input = use the pages to answer a question in real time; ai-train = train or fine-tune AI models.

${group(['*'])}

${group(AI_CRAWLERS)}

Sitemap: ${SITE_URL}/sitemap.xml
`
    : 'User-agent: *\nDisallow: /\n'
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } })
}
