import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { breadcrumbLd, postListLd, withShare } from '@/lib/seo'
import { JsonLd } from '@/components/seo/JsonLd'
import { ContentPage, Empty, Pager, PostCard, TagBar, Unavailable } from '@/components/content/parts'
import { MIN_BLOG_POSTS_LISTED, getTags, isUnknownTag, listPosts, tagOf, tagViewRobots } from '@/lib/content'

/** noindex (but links still followed) until the blog has enough articles to be worth listing; articles themselves are always indexable. The topic views (?tag=) are never indexed. */
export async function generateMetadata({ searchParams }: { searchParams: Promise<{ tag?: string }> }): Promise<Metadata> {
  const all = await listPosts('blog', { pageSize: 1 })
  const thin = !all.ok || all.data.total < MIN_BLOG_POSTS_LISTED
  const tag = tagOf((await searchParams).tag)
  return withShare({
    title: 'Blog — AI Presentations, Design, Storytelling',
    description: 'Practical articles on making better presentations with AI: structure, design, storytelling and the tools that save time.',
    alternates: { canonical: '/blog' },
    ...(thin ? { robots: { index: false, follow: true } } : tagViewRobots(tag)),
  })
}

export const revalidate = 60

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ tag?: string; page?: string }> }) {
  const sp = await searchParams
  const page = Math.max(1, Math.min(500, Number.parseInt(sp.page ?? '1', 10) || 1))
  const tag = tagOf(sp.tag)
  const [list, tags] = await Promise.all([listPosts('blog', { page, ...(tag ? { tag } : {}), pageSize: 12 }), getTags('blog')])
  if (isUnknownTag(tag, tags)) notFound()
  return (
    <ContentPage eyebrow="The SlidesDone blog" title="Ideas for better presentations" intro="Practical articles on structure, design and storytelling, and how to get a great deck done in less time.">
      {!list.ok ? <Unavailable what="blog" /> : (
        <>
          <JsonLd data={breadcrumbLd([['Home', '/'], ['Blog', '/blog']])} />
          <JsonLd data={postListLd('Blog', '/blog', 'The SlidesDone blog', list.data.items)} />
          {tags.ok && <TagBar kind="blog" tags={tags.data} {...(tag ? { active: tag } : {})} />}
          {list.data.items.length === 0 ? <Empty>{tag ? `No articles about “${tag}” yet.` : 'The first articles are coming soon.'}</Empty> : (
            <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {list.data.items.map((p, i) => <li key={p.id} className={`list-none ${i === 0 && p.featured && page === 1 && !tag ? 'md:col-span-2 lg:col-span-3' : ''}`}><PostCard p={p} big={i === 0 && p.featured && page === 1 && !tag} /></li>)}
            </ul>
          )}
          <Pager kind="blog" page={list.data.page} pages={list.data.pages} {...(tag ? { tag } : {})} />
        </>
      )}
    </ContentPage>
  )
}
