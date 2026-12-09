import { and, eq } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { db } from '../db/index.ts'
import { post } from '../db/schema.ts'
import { type Kind, RESERVED_SLUGS, slugify } from './posts.ts'

/** an address nobody uses yet: "my-title", then "my-title-2"… */
export async function freeSlug(kind: Kind, base: string, ignoreId?: string): Promise<string> {
  const root = (slugify(base) || 'post').replace(/-+$/, '')
  for (let i = 1; i < 200; i++) {
    const s = i === 1 ? root : `${root.slice(0, 76)}-${i}`
    if (RESERVED_SLUGS.has(s)) continue
    const [hit] = await db.select({ id: post.id }).from(post).where(and(eq(post.kind, kind), eq(post.slug, s))).limit(1)
    if (!hit || hit.id === ignoreId) return s
  }
  return `${root.slice(0, 60)}-${nanoid(6).toLowerCase().replace(/[^a-z0-9]/g, 'x')}`
}
