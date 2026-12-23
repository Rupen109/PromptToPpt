import { existsSync } from 'node:fs'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { seedBilling } from '../billing/seed.ts'
import { seedBlogDrafts } from '../content/seed-blog.ts'
import { seedNewsDrafts } from '../content/seed-news.ts'
import { seedGuides, upgradeGuideDescriptions, upgradeGuideText } from '../content/seed-guides.ts'
import { db, pool } from './index.ts'

// from source (src/db/migrate.ts) the folder is two levels up; from the built image (dist/migrate.js) it sits next to dist/
const folder = [new URL('../drizzle', import.meta.url), new URL('../../drizzle', import.meta.url)].find((u) => existsSync(new URL('meta/_journal.json', u + '/')))
if (!folder) throw new Error('migrations folder not found')
await migrate(db, { migrationsFolder: folder.pathname })
console.log('Migrations applied')
await seedBilling()
console.log('Plan catalogue seeded')
console.log(`Guides: ${await seedGuides()} added, ${await upgradeGuideDescriptions()} descriptions refreshed, ${await upgradeGuideText()} corrected sentences`) // the shipped guides, only those not there yet; untouched old descriptions moved to the rewritten ones (content/seed-guides.ts)
console.log(`Blog: ${await seedBlogDrafts()} article drafts added`) // the shipped articles as drafts for the owner to publish; never published or overwritten here (content/seed-blog.ts)
console.log(`Trending: ${await seedNewsDrafts()} hand-written drafts added`) // hand-written Trending items as drafts for the owner to publish (content/seed-news.ts)
await pool.end()
