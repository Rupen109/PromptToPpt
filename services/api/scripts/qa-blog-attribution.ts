/**
 * QA only — helpers for e2e suite 142 (blog article → sign-up source). Refuses in production.
 *   tsx scripts/qa-blog-attribution.ts post-add <slug> [author]   a published blog article with five sections
 *   tsx scripts/qa-blog-attribution.ts post-del <slug>
 *   tsx scripts/qa-blog-attribution.ts source <email>             prints the account's signup source (or "null")
 *   tsx scripts/qa-blog-attribution.ts user-del <email>
 */
import { eq } from 'drizzle-orm'
import { db, pool } from '../src/db/index.ts'
import { isProd } from '../src/env.ts'
import { post, user } from '../src/db/schema.ts'

if (isProd) { console.error('Refusing to run in production'); process.exit(1) }
const [cmd, arg, extra] = process.argv.slice(2)
if (!cmd || !arg) { console.error('Usage: qa-blog-attribution <post-add|post-del|source|user-del> <slug|email> [author]'); process.exit(1) }

if (cmd === 'post-add') {
  const body = ['## One', 'text one words', '## Two', 'text two', '## Three', 'text three', '## Four', 'text four', '## Five', 'text five'].join('\n\n')
  await db.insert(post).values({ id: `qa-${arg}`, kind: 'blog', slug: arg, title: 'QA attribution article', summary: 'A test summary.', body, tags: ['qa'], authorName: extra ?? 'SlidesDone team', status: 'published', publishedAt: new Date(), readingMinutes: 2 }).onConflictDoNothing()
  console.log('added')
} else if (cmd === 'post-del') {
  await db.delete(post).where(eq(post.slug, arg)); console.log('deleted')
} else if (cmd === 'source') {
  const [u] = await db.select({ s: user.signupSource }).from(user).where(eq(user.email, arg.toLowerCase())).limit(1)
  console.log(u ? String(u.s) : 'no-user')
} else if (cmd === 'user-del') {
  await db.delete(user).where(eq(user.email, arg.toLowerCase())).catch((e) => console.error('not deleted:', (e as Error).message)); console.log('done')
}
await pool.end()
