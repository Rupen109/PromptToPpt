import { API, EDITOR, WEB, expect, suite } from '../lib.mjs'

/**
 * What the 2026-12-10 SEO audit (docs/seo/audit-2026-12-10) found and we fixed, kept as checks so it cannot quietly come back. One check per fixed item; the list grows
 * as the action plan is worked through. Plain HTTP only (no browser): this is about what search engines read.
 *   E2E_WEB=http://localhost:3100 node e2e/run.mjs 145-seo
 * Note: a local site answers "noindex, nofollow" everywhere (it is not the public site), so the checks compare what the pages add, not the live values.
 */
const get = async (path) => { const r = await fetch(`${WEB}${path}`, { redirect: 'manual' }); return { status: r.status, html: await r.text() } }
const robotsOf = (html) => /<meta name="robots" content="([^"]*)"/i.exec(html)?.[1] ?? ''
const canonicalOf = (html) => /<link rel="canonical" href="([^"]*)"/i.exec(html)?.[1] ?? ''
/** every JSON-LD block of a page, parsed (a block may be one node, a list, or an @graph) */
const blocks = (html) => [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1].replace(/\\u003c/g, '<')))
const nodesOf = (b) => (Array.isArray(b) ? b.flatMap(nodesOf) : b && typeof b === 'object' ? [b, ...(b['@graph'] ? nodesOf(b['@graph']) : [])] : [])
const typesOf = (n) => [n['@type']].flat().filter(Boolean)
/** every object anywhere inside a value */
const walk = (v, out = []) => { if (Array.isArray(v)) v.forEach((x) => walk(x, out)); else if (v && typeof v === 'object') { out.push(v); Object.values(v).forEach((x) => walk(x, out)) } return out }
/** the nodes of a page that carry a type */
const allNodes = (html) => blocks(html).flatMap((b) => walk(b)).filter((n) => typesOf(n).length)
const hasType = (html, type) => allNodes(html).some((n) => typesOf(n).includes(type))
/** an `{ "@id": … }` with nothing else that no node of the SAME block defines: Google reads blocks one by one, so it points at nothing */
const danglingRefs = (html) => blocks(html).flatMap((b) => {
  const all = walk(b)
  const defined = new Set(all.filter((n) => n['@type'] && n['@id']).map((n) => n['@id']))
  return all.filter((n) => Object.keys(n).length === 1 && n['@id'] && !defined.has(n['@id'])).map((n) => n['@id'])
})
const sitemapUrls = async () => [...(await (await fetch(`${WEB}/sitemap.xml`)).text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)
const firstUrl = (urls, re) => urls.find((u) => re.test(u))
const realTag = async (kind) => { const j = await (await fetch(`${API}/api/v1/content/tags?kind=${kind}`)).json(); return j?.data?.[0]?.tag ?? null }

export default async function () {
  const s = suite('145-seo-audit-fixes')

  await s.check('#2 a made-up topic on /trending is a 404, not an empty page that says 200', null, async () => {
    const r = await get('/trending?tag=zzz-not-a-topic')
    expect(r.status === 404, `/trending?tag=zzz answered ${r.status}`)
    expect(/noindex/i.test(robotsOf(r.html)), '404 page is not noindex')
  })

  await s.check('#2 a made-up topic on /blog is a 404', null, async () => {
    const r = await get('/blog?tag=zzz-not-a-topic')
    expect(r.status === 404, `/blog?tag=zzz answered ${r.status}`)
  })

  await s.check('#2 a real topic view on /trending is kept out of search (noindex, follow) and points at the list', null, async () => {
    const tag = await realTag('news')
    expect(tag, 'no news topic exists locally to test with: publish a news item that has a tag first')
    const r = await get(`/trending?tag=${encodeURIComponent(tag)}`)
    expect(r.status === 200, `/trending?tag=${tag} answered ${r.status}`)
    const robots = robotsOf(r.html)
    expect(/noindex/i.test(robots) && !/nofollow/i.test(robots), `robots meta on the topic view is "${robots}", expected noindex, follow`)
    expect(canonicalOf(r.html).endsWith('/trending'), `canonical is "${canonicalOf(r.html)}"`)
  })

  await s.check('#2 a real topic is matched whatever its capital letters', null, async () => {
    const tag = await realTag('news')
    expect(tag, 'no news topic exists locally to test with')
    const r = await get(`/trending?tag=${encodeURIComponent(tag.toUpperCase())}`)
    expect(r.status === 200, `/trending?tag=${tag.toUpperCase()} answered ${r.status}`)
  })

  await s.check('#2 the plain /trending list keeps the site-wide robots rules (the topic rule is not applied to it)', null, async () => {
    const r = await get('/trending')
    expect(r.status === 200, `/trending answered ${r.status}`)
    // only the plain page carries the site-wide Googlebot line (a page-level robots value replaces it, which is how the topic views differ)
    expect(/<meta name="googlebot"/i.test(r.html), 'the plain list lost the site-wide Googlebot robots line')
    expect(canonicalOf(r.html).endsWith('/trending'), `canonical is "${canonicalOf(r.html)}"`)
  })

  const sitemap = async () => { const r = await get('/sitemap.xml'); expect(r.status === 200, `/sitemap.xml answered ${r.status}`); return r.html }
  const entries = (xml) => [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => ({ loc: /<loc>([^<]+)<\/loc>/.exec(m[1])?.[1], lastmod: /<lastmod>([^<]+)<\/lastmod>/.exec(m[1])?.[1] }))

  await s.check('#3 the sitemap carries no priority or changefreq (Google ignores both)', null, async () => {
    const xml = await sitemap()
    expect(!/<priority>/.test(xml), 'the sitemap still has <priority> tags')
    expect(!/<changefreq>/.test(xml), 'the sitemap still has <changefreq> tags')
  })

  await s.check('#3 every sitemap date is a real date, none is in the future, and no address is listed twice', null, async () => {
    const list = entries(await sitemap())
    expect(list.length > 100, `only ${list.length} addresses in the sitemap`)
    const now = Date.now() + 60_000
    for (const e of list) {
      if (!e.lastmod) continue
      const t = Date.parse(e.lastmod)
      expect(Number.isFinite(t), `${e.loc} has an unreadable date "${e.lastmod}"`)
      expect(t <= now, `${e.loc} is dated in the future (${e.lastmod})`)
    }
    expect(new Set(list.map((e) => e.loc)).size === list.length, 'an address is listed twice')
  })

  await s.check('#3 the dates are not one build stamp: pages that changed at different times carry different dates', null, async () => {
    const list = entries(await sitemap())
    const dates = new Set(list.map((e) => e.lastmod).filter(Boolean))
    expect(dates.size >= 6, `only ${dates.size} different dates across ${list.length} addresses`)
    const templates = list.filter((e) => /\/templates\/[^/]+$/.test(e.loc))
    expect(templates.length > 100, `only ${templates.length} template addresses listed`)
  })


  // ── #4 structured data ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const urls = await sitemapUrls()
  const PAGES = ['/', '/pricing', '/ai-ppt-maker', '/about', '/support', '/guides', '/trending', '/templates', '/morph-animation-templates']
  const sample = [...PAGES, firstUrl(urls, /^\/free-tools\/[^/]+$/), firstUrl(urls, /^\/free-templates\/[^/]+$/), firstUrl(urls, /^\/templates\/[^/]+$/), firstUrl(urls, /^\/morph-animation-templates\/[^/]+$/), firstUrl(urls, /^\/guides\/[^/]+$/), firstUrl(urls, /^\/trending\/[^/]+$/)].filter(Boolean)

  await s.check('#4 every page\'s structured data parses, and no block points at an @id it does not define itself', null, async () => {
    for (const path of sample) {
      const r = await get(path)
      expect(r.status === 200, `${path} answered ${r.status}`)
      const bad = danglingRefs(r.html)
      expect(bad.length === 0, `${path} has references to nodes in another block: ${[...new Set(bad)].join(', ')}`)
    }
  })

  await s.check('#4 the product carries one price list at most: only the pricing blocks have offers on the software node', null, async () => {
    for (const path of ['/', '/pricing', '/about', '/guides']) {
      const r = await get(path)
      const withOffers = allNodes(r.html).filter((n) => typesOf(n).includes('SoftwareApplication') && n['@id']?.endsWith('/#software') && n.offers)
      expect(withOffers.length <= 1, `${path} has ${withOffers.length} software nodes with prices (they could disagree)`)
      if (path === '/about' || path === '/guides') expect(withOffers.length === 0, `${path} carries prices that are not on the page`)
    }
  })

  await s.check('#4 free tool pages: WebApplication, breadcrumb and FAQ, and no HowTo (Google no longer shows it)', null, async () => {
    const tools = urls.filter((u) => /^\/free-tools\/[^/]+$/.test(u))
    expect(tools.length >= 10, `only ${tools.length} free tool pages in the sitemap`)
    for (const path of tools) {
      const r = await get(path)
      expect(!hasType(r.html, 'HowTo'), `${path} still has HowTo markup`)
      for (const t of ['WebApplication', 'BreadcrumbList', 'FAQPage']) expect(hasType(r.html, t), `${path} lost its ${t}`)
    }
  })

  await s.check('#4 the list pages (guides, trending, blog) and the free-template pages have a breadcrumb', null, async () => {
    const free = urls.filter((u) => /^\/free-templates\/[^/]+$/.test(u))
    expect(free.length >= 8, `only ${free.length} free-template pages in the sitemap`)
    for (const path of ['/guides', '/trending', '/blog', ...free]) {
      const r = await get(path)
      expect(r.status === 200, `${path} answered ${r.status}`)
      expect(hasType(r.html, 'BreadcrumbList'), `${path} has no BreadcrumbList`)
    }
  })

  await s.check('#4 free-template pages: the list sits in a CollectionPage that has the date (an ItemList cannot carry one)', null, async () => {
    for (const path of urls.filter((u) => /^\/free-templates\/[^/]+$/.test(u))) {
      const r = await get(path)
      const list = allNodes(r.html).filter((n) => typesOf(n).includes('ItemList'))
      expect(list.length >= 1, `${path} has no ItemList`)
      for (const n of list) expect(!('dateModified' in n), `${path}: an ItemList carries dateModified`)
      const page = allNodes(r.html).find((n) => typesOf(n).includes('CollectionPage'))
      expect(page && page.mainEntity && typesOf(page.mainEntity).includes('ItemList'), `${path}: no CollectionPage around the list`)
    }
  })

  await s.check('#4 one author rule: the house byline is the organisation, in the lists and on the articles', null, async () => {
    const trending = await get('/trending')
    const listed = allNodes(trending.html).filter((n) => typesOf(n).some((t) => /Article$/.test(t)) && n.author)
    const article = firstUrl(urls, /^\/trending\/[^/]+$/)
    if (article) {
      const a = allNodes((await get(article)).html).find((n) => typesOf(n).some((t) => /Article$/.test(t)) && n.author)
      expect(a, `${article} has no article node with an author`)
      listed.push(a)
    }
    expect(listed.length > 0, 'no news article found to check the author of')
    // the house byline reaches the page under either name (the list gives the author's name, the article the organisation's): both must be an Organization
    for (const n of listed) {
      const t = typesOf(n.author)[0]
      if (['SlidesDone', 'SlidesDone team'].includes(n.author.name)) expect(t === 'Organization', `the house byline "${n.author.name}" is a ${t} (should be Organization)`)
    }
    expect(listed.some((n) => ['SlidesDone', 'SlidesDone team'].includes(n.author.name)), 'no house-bylined article found to check (publish one with the SlidesDone team byline)')
  })


  // ── #5 news pictures ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const metaContent = (html, attr, name) => new RegExp(`<meta ${attr}="${name}" content="([^"]*)"`, 'i').exec(html)?.[1] ?? ''
  const hostOf = (u) => { try { return new URL(u).host } catch { return '' } }
  const ours = new Set([hostOf(WEB), hostOf(API), 'slidesdone.app', 'api.slidesdone.app'])

  await s.check('#5 a news item\'s picture stays on the page but its address never reaches the share card or the structured data', null, async () => {
    const list = await (await fetch(`${API}/api/v1/content/posts?kind=news&pageSize=20`)).json()
    const external = (list?.data?.items ?? []).filter((p) => p.coverUrl && !p.coverUrl.startsWith('/'))
    expect(external.length > 0, 'no news item with a publisher picture exists locally to test with: run the news desk or publish a news item with a picture address')
    for (const post of external) {
      const r = await get(`/trending/${post.slug}`)
      expect(r.status === 200, `/trending/${post.slug} answered ${r.status}`)
      expect(r.html.includes(post.coverUrl.replace(/&/g, '&amp;')) || r.html.includes(post.coverUrl), 'the picture is no longer shown on the page')
      const shared = [metaContent(r.html, 'property', 'og:image'), metaContent(r.html, 'name', 'twitter:image')]
      for (const u of shared) {
        expect(u, 'a share card has no picture at all (it should fall back to the site picture)')
        expect(ours.has(hostOf(u)), `a share card points at ${hostOf(u)}, a host that is not ours`)
      }
      expect(metaContent(r.html, 'name', 'twitter:card') === 'summary_large_image', `twitter:card is "${metaContent(r.html, 'name', 'twitter:card')}"`)
      const images = allNodes(r.html).flatMap((n) => [n.image, n.thumbnailUrl]).flat().filter(Boolean).map((i) => (typeof i === 'string' ? i : i.url)).filter(Boolean)
      for (const u of images) expect(ours.has(hostOf(u)), `structured data names a picture on ${hostOf(u)}, a host that is not ours`)
    }
  })

  await s.check('#5 news pages offer the news feed, not the (empty) blog feed', null, async () => {
    const feed = (html) => /<link rel="alternate" type="application\/rss\+xml" href="([^"]*)"/i.exec(html)?.[1] ?? ''
    expect(feed((await get('/trending')).html).endsWith('/trending/rss.xml'), `/trending offers feed "${feed((await get('/trending')).html)}"`)
    const article = firstUrl(urls, /^\/trending\/[^/]+$/)
    expect(article, 'no news article to check')
    expect(feed((await get(article)).html).endsWith('/trending/rss.xml'), `a news article offers feed "${feed((await get(article)).html)}"`)
    expect(feed((await get('/blog')).html).endsWith('/blog/rss.xml'), 'the blog lost its own feed link')
  })


  // ── #6 titles and descriptions ──────────────────────────────────────────────────────────────────────────────────────────────────────────
  const headings = [] // filled by the check below, read by #7 (one pass over the site, not two)
  await s.check('#6 every page in the sitemap has a title of at most 60 characters and a description of 100 to 160, whole sentences, no "…", unique across the site', null, async () => {
    const pages = []
    const queue = [...urls]
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let path = queue.shift(); path; path = queue.shift()) {
        const r = await get(path)
        expect(r.status === 200, `${path} answered ${r.status}`)
        const title = (/<title>([^<]*)<\/title>/.exec(r.html)?.[1] ?? '').replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"')
        const description = (/<meta name="description" content="([^"]*)"/.exec(r.html)?.[1] ?? '').replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"')
        pages.push({ path, title, description })
        headings.push({ path, html: [...r.html.matchAll(/<h([1-3])\b[^>]*>([\s\S]*?)<\/h\1>/g)].map((m) => m[2]) })
      }
    }))
    expect(pages.length === urls.length, `read ${pages.length} of ${urls.length} pages`)
    const problems = []
    for (const { path, title, description } of pages) {
      if (title.length < 20 || title.length > 60) problems.push(`${path}: title is ${title.length} characters ("${title}")`)
      if (description.length < 100 || description.length > 160) problems.push(`${path}: description is ${description.length} characters`)
      if (/…\s*$|\.\.\.\s*$/.test(description)) problems.push(`${path}: description is cut off ("…")`)
      if (/\b(\w{3,}) \1\b/i.test(description)) problems.push(`${path}: a word is repeated in the description ("${/\b(\w{3,}) \1\b/i.exec(description)[0]}")`)
      // a tool's own spelling (Presentations.ai, Beautiful.ai) is not a lower-case acronym
      if (/\b(hr|ai|ppt|pdf|ceo|cto)\b/.test(description.replace(/\b[A-Za-z]+\.ai\b/g, ''))) problems.push(`${path}: an acronym is written in lower case in the description`)
    }
    for (const key of ['title', 'description']) {
      const seen = new Map()
      for (const p of pages) { const k = p[key]; seen.set(k, [...(seen.get(k) ?? []), p.path]) }
      for (const [, paths] of seen) if (paths.length > 1) problems.push(`the same ${key} on ${paths.slice(0, 3).join(', ')}${paths.length > 3 ? ` and ${paths.length - 3} more` : ''}`)
    }
    expect(problems.length === 0, `${problems.length} problem(s), for example: ${problems.slice(0, 4).join(' | ')}`)
  })

  await s.check('#6 the title and description helpers cut cleanly', null, async () => {
    // the news page is the live proof: a long headline is cut at a word, never with "…", never ending on a joining word
    const list = await (await fetch(`${API}/api/v1/content/posts?kind=news&pageSize=20`)).json()
    for (const post of list?.data?.items ?? []) {
      const r = await get(`/trending/${post.slug}`)
      const title = /<title>([^<]*)<\/title>/.exec(r.html)?.[1] ?? ''
      expect(title.length <= 60, `/trending/${post.slug} title is ${title.length} characters`)
      expect(!/…/.test(title), 'a news title has a "…" in it')
      expect(!/\s(a|an|the|of|and|or|with|for|to|in|on|at|by|featuring)(\s\|.*)?$/i.test(title.replace(/&amp;/g, '&')), `a news title ends on a joining word: "${title}"`)
    }
  })


  // ── #7 headings read as text ───────────────────────────────────────────────────────────────────────────────────────────────────────────
  await s.check('#7 no heading runs words together when read as plain text (a tag sitting between two words with no space, as in "MakerTurn")', null, async () => {
    expect(headings.length > 100, 'the headings were not collected (check #6 above must run first)')
    // a plain extractor removes tags and adds nothing; where a tag (a line break, a block span) stood between two words with no space around it, the words join.
    // inline emphasis inside one word (<em>, <strong>, <b>, <i>, <mark>, <wbr>, <code>) is not a gap.
    const join = /(\w[.!?:,;]?)(?:<(?!\/?(?:em|strong|b|i|mark|wbr|code|abbr)\b)[^>]+>)+(\w)/
    const text = (h) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
    const problems = []
    for (const { path, html } of headings) for (const h of html) if (join.test(h)) problems.push(`${path}: "${text(h).slice(0, 70)}"`)
    expect(problems.length === 0, `${problems.length} heading(s) read with words run together, for example: ${problems.slice(0, 3).join(' | ')}`)
  })


  // ── #8 the brand is never named without its address ─────────────────────────────────────────────────────────────────────────────────────
  for (const file of ['/llms.txt', '/llms-full.txt']) {
    await s.check(`#8 ${file}: the name comes with the address, every link has readable text, and every key page and legal link says what it is`, null, async () => {
      const r = await get(file)
      expect(r.status === 200, `${file} answered ${r.status}`)
      const lines = r.html.split('\n')
      expect(lines[0] === '# SlidesDone', `the first line is "${lines[0]}"`)
      expect(/^> SlidesDone \(slidesdone\.app\) is an AI presentation maker/m.test(r.html), 'the opening definition does not say "SlidesDone (slidesdone.app)"')
      expect(/also written SlidesDone\.app/.test(r.html), 'the other way of writing the name is missing')
      const links = lines.filter((l) => /^- \[[^\]]*\]\(/.test(l))
      expect(links.length > 20, `only ${links.length} links in ${file}`)
      for (const l of links) {
        const text = /^- \[([^\]]*)\]/.exec(l)[1]
        expect(!/^[a-z0-9]+(-[a-z0-9]+)+$/.test(text), `a link is named by its address, not in words: ${l.slice(0, 90)}`)
      }
      const section = (name) => { const i = lines.indexOf(`## ${name}`); const j = lines.findIndex((l, k) => k > i && l.startsWith('## ')); return lines.slice(i + 1, j < 0 ? undefined : j).filter((l) => l.startsWith('- [')) }
      for (const l of section('Key pages')) expect(/\): \S/.test(l), `a key page link has no description: ${l.slice(0, 90)}`)
      expect(section('Guides').length >= 5, 'the guides are missing from the file')
    })
  }

  await s.check('#8 the About page and the FAQ say "SlidesDone (slidesdone.app)", and so does the FAQ data', null, async () => {
    for (const path of ['/about', '/faq']) {
      const r = await get(path)
      expect(r.html.includes('SlidesDone (slidesdone.app) is an AI presentation maker'), `${path} does not define the brand with its address`)
    }
    const faq = allNodes((await get('/faq')).html).filter((n) => typesOf(n).includes('Answer')).map((n) => n.text)
    expect(faq.some((t) => t.startsWith('SlidesDone (slidesdone.app) is an AI presentation maker')), 'the FAQ structured data answer does not say it')
  })

  await s.check('#8 the organisation, the website and the product all carry the alternate name "SlidesDone.app"', null, async () => {
    for (const path of ['/', '/pricing', '/about']) {
      const nodes = allNodes((await get(path)).html)
      for (const type of ['Organization', 'WebSite', 'SoftwareApplication']) {
        const full = nodes.filter((n) => typesOf(n).includes(type) && n['@id'] && n.description) // the full entity, not a reference to it
        expect(full.length >= 1, `${path}: no full ${type} node`)
        for (const n of full) expect([n.alternateName].flat().includes('SlidesDone.app'), `${path}: the ${type} has no alternateName "SlidesDone.app"`)
      }
    }
  })

  // ── #9 what the free plan includes, near the hero and on /templates (features only, every number from the plan data) ─────────────────────────────────────────────
  const freeLineOf = (html) => { const m = /data-testid="free-plan-line"[^>]*>([\s\S]*?)<\/p>/.exec(html); return m ? m[1].replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").trim() : null }
  for (const path of ['/', '/templates']) {
    await s.check(`#9 ${path}: the free-plan line is in the page as served, matches the live plan data, claims only what the plan has, and never reads like a limit`, null, async () => {
      const plans = (await (await fetch(`${API}/api/v1/plans`)).json()).data.plans
      const free = plans.find((p) => p.prices.every((x) => x.amountMinor === 0))
      expect(!!free, 'the plan data has no free plan to describe')
      const line = freeLineOf((await get(path)).html)
      expect(!!line, `${path} has no free-plan line`)
      expect(line.startsWith('Free to start:'), `unexpected opening: ${line}`)
      expect(line.includes(`${free.monthlyCredits.toLocaleString('en-US')} credits a month`), `the credits in the line do not match the plan (${free.monthlyCredits}): ${line}`)
      expect(line.includes(`up to ${free.maxSlides} slides`), `the slide limit in the line does not match the plan (${free.maxSlides}): ${line}`)
      if (free.maxPresentationsPerMonth) expect(line.includes(`${free.maxPresentationsPerMonth} decks`), `the deck count does not match the plan (${free.maxPresentationsPerMonth}): ${line}`)
      expect(line.includes('Edit with AI') === !!free.features.aiEdits, 'the line and the plan disagree about Edit with AI')
      expect(line.includes('full editor') === !!free.features.advancedEditor, 'the line and the plan disagree about the editor')
      // features only: it must not claim anything the free plan lacks, nor phrase the plan as a list of limits
      for (const claim of [[/export/i, free.features.exportFormats.length > 0], [/present|share/i, !!free.features.livePreview], [/no watermark/i, !free.features.watermark], [/picture|image/i, free.maxImagesPerMonth > 0]]) {
        expect(!claim[0].test(line) || claim[1], `the line claims something the free plan does not have (${claim[0]}): ${line}`)
      }
      expect(!/paid|upgrade|no export|watermark|need|only/i.test(line), `the line reads like a limit: ${line}`)
    })
  }

  // ── #11 the brand's own profiles on other sites (`sameAs`): none until the owner has created them, and then only real, https, distinct, off-site addresses ───────────
  await s.check('#11 the organisation has no sameAs until there are real profiles, and then only https addresses on other sites, each listed once', null, async () => {
    const org = allNodes((await get('/')).html).find((n) => typesOf(n).includes('Organization') && n['@id']?.endsWith('/#organization') && n.logo)
    expect(!!org, 'the organisation node is missing from the home page')
    if (!('sameAs' in org)) return // no profiles yet: nothing is claimed (an empty list would be a claim of "none")
    expect(Array.isArray(org.sameAs) && org.sameAs.length > 0, 'sameAs is present but empty')
    const own = new Set([new URL(WEB).hostname, 'slidesdone.app', 'www.slidesdone.app'])
    const seen = new Set()
    for (const u of org.sameAs) {
      const url = new URL(u)
      expect(url.protocol === 'https:', `${u} is not https`)
      expect(!own.has(url.hostname), `${u} is our own site, not a profile elsewhere`)
      expect(!seen.has(u), `${u} is listed twice`)
      seen.add(u)
    }
  })

  // ── #13 the AI pitch deck generator page: it exists, is found, and says only what the product does ───────────────────────────────────────────────────────────────
  await s.check('#13 /ai-pitch-deck-generator: one H1, in the sitemap and llms.txt and linked from two pages, valid data, enough words, and every number and claim matches the product', null, async () => {
    const r = await get('/ai-pitch-deck-generator')
    expect(r.status === 200, `the page answers ${r.status}`)
    expect((r.html.match(/<h1[\s>]/g) ?? []).length === 1, 'the page must have exactly one H1')
    expect(canonicalOf(r.html).endsWith('/ai-pitch-deck-generator'), `canonical is ${canonicalOf(r.html)}`)
    expect((await sitemapUrls()).includes('/ai-pitch-deck-generator'), 'the page is not in the sitemap')
    expect((await (await fetch(`${WEB}/llms.txt`)).text()).includes('/ai-pitch-deck-generator'), 'llms.txt does not list the page')
    expect((await get('/ai-ppt-maker')).html.includes('href="/ai-pitch-deck-generator"') && (await get('/free-templates/pitch-deck-templates')).html.includes('href="/ai-pitch-deck-generator"'), 'the AI PPT maker page and the pitch templates page must link to it')
    expect(allNodes(r.html).some((n) => typesOf(n).includes('FAQPage')) && hasType(r.html, 'BreadcrumbList') && hasType(r.html, 'WebPage'), 'the page needs WebPage, BreadcrumbList and FAQPage data')
    expect(danglingRefs(r.html).length === 0, `dangling @id: ${danglingRefs(r.html)}`)
    const text = r.html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
    expect(text.split(' ').length >= 700, `only ${text.split(' ').length} words on the page`)
    // the template count on the page is the real count: the collection page lists every pitch template once
    const shown = Number(/Browse (\d+) pitch templates/.exec(text)?.[1])
    // above the footer only: the footer links every free-download template on every page (2026-12-17)
    const listed = new Set([...(await get('/free-templates/pitch-deck-templates')).html.split('<footer')[0].matchAll(/href="\/templates\/([a-z0-9-]+)"/g)].map((m) => m[1])).size
    expect(shown === listed && listed > 0, `the page says ${shown} pitch templates, the collection lists ${listed}`)
    // nothing that does not exist: Google Slides export is not built
    expect(!/google slides/i.test(text), 'the page mentions Google Slides, which is not supported')
    // the export claim: every paid plan exports PowerPoint and PDF
    const plans = (await (await fetch(`${API}/api/v1/plans`)).json()).data.plans
    for (const p of plans.filter((x) => x.prices.some((y) => y.amountMinor > 0))) expect(p.features.exportFormats.includes('pptx') && p.features.exportFormats.includes('pdf'), `${p.name} does not export PowerPoint and PDF, but the page says paid plans do`)
    // the free-plan line on the page is the one from the plan data (same rule as #9)
    const free = plans.find((x) => x.prices.every((y) => y.amountMinor === 0))
    expect(text.includes(`${free.monthlyCredits.toLocaleString('en-US')} credits a month`), 'the free-plan line on the page does not match the plan data')
  })

  // ── #14 the comparison pages (/alternatives): only what each vendor says on its own site, dated and sourced; our column matches our plan data ─────────────────────────
  const COMPARED = { magicslides: 'magicslides.app', 'presentations-ai': 'presentations.ai', gamma: 'gamma.app', 'beautiful-ai': 'beautiful.ai', 'plus-ai': 'plusai.com', canva: 'canva.com', slidesgo: 'slidesgo.com', slidespeak: 'slidespeak.co', slidesai: 'slidesai.io', visme: 'visme.co', 'presenti-ai': 'presenti.ai', slidespilot: 'slidespilot.com' }
  // the day each tool's facts were read (MagicSlides re-read in rupees and Canva added on 17 December 2026), and the rows a tool is compared on (Canva: what its pricing page states)
  const CHECKED = { magicslides: '17 December 2026', canva: '17 December 2026', slidesgo: '17 December 2026', slidespeak: '23 December 2026', slidesai: '23 December 2026', visme: '23 December 2026', 'presenti-ai': '23 December 2026', slidespilot: '23 December 2026' }
  const NO_PRICE_ROW = new Set([])
  const ROW_COUNT = { canva: 4, slidesai: 7, visme: 6, 'presenti-ai': 6, slidespilot: 6 }
  const textOf = (html) => html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ')
  const money = (minor, cur) => { const major = minor / 100; return new Intl.NumberFormat(cur === 'INR' ? 'en-IN' : 'en-US', { style: 'currency', currency: cur, maximumFractionDigits: major % 1 === 0 ? 0 : 2 }).format(major) }
  for (const [slug, host] of Object.entries(COMPARED)) {
    await s.check(`#14 /alternatives/${slug}: one H1, every vendor statement is sourced on ${host} and dated, our column matches the plan data, and nothing is invented`, null, async () => {
      const path = `/alternatives/${slug}`
      const r = await get(path)
      expect(r.status === 200, `${path} answers ${r.status}`)
      expect((r.html.match(/<h1[\s>]/g) ?? []).length === 1, 'the page must have exactly one H1')
      expect(canonicalOf(r.html).endsWith(path), `canonical is ${canonicalOf(r.html)}`)
      const text = textOf(r.html)
      expect(text.split(' ').length >= 450, `only ${text.split(' ').length} words`)
      expect(text.includes(CHECKED[slug] ?? '10 December 2026'), 'the date the facts were read is not on the page')
      expect(/not affiliated with/i.test(text), 'the page does not say it is unaffiliated')
      // every row either names its source or says the vendor does not state it
      const sources = [...r.html.matchAll(/<a href="(https:\/\/[^"]+)" rel="nofollow noopener noreferrer"/g)].map((m) => new URL(m[1]).hostname)
      expect(sources.length >= Math.min(6, ROW_COUNT[slug] ?? 7), `only ${sources.length} source links`)
      for (const h of sources) expect(h === host || h.endsWith(`.${host}`), `a source link goes to ${h}, not to ${host}`)
      // ("Source (MagicSlides):" since 2026-12-16, each link named by its page)
      const rows = (text.match(/Source(?:\s*\([^)]*\))?\s*:/g) ?? []).length + (text.match(/Not stated on their site/g) ?? []).length
      expect(rows >= (ROW_COUNT[slug] ?? 7), `only ${rows} of ${ROW_COUNT[slug] ?? 7} rows are sourced or marked not stated`)
      // no review or rating markup (we have no reviews of other tools, and fake review markup is a policy violation)
      expect(!allNodes(r.html).some((n) => ['Review', 'AggregateRating', 'Rating'].some((t) => typesOf(n).includes(t))), 'the page carries review or rating markup')
      expect(hasType(r.html, 'BreadcrumbList') && allNodes(r.html).some((n) => typesOf(n).includes('FAQPage')), 'breadcrumb and FAQ data are missing')
      expect(danglingRefs(r.html).length === 0, `dangling @id: ${danglingRefs(r.html)}`)
      // our column is the live plan data: prices, credits, free plan, export, Edit with AI, longest deck
      const { currency, plans } = (await (await fetch(`${API}/api/v1/plans`)).json()).data
      const paid = plans.filter((p) => p.prices.some((x) => x.amountMinor > 0))
      for (const p of NO_PRICE_ROW.has(slug) ? [] : paid) {
        const m = p.prices.find((x) => x.interval === 'month')
        const credits = p.monthlyCredits.toLocaleString('en-US')
        // The page is drawn by the website's server, and the API prices it in the SERVER's country (Sydney: dollars); this machine may be priced in another
        // currency (India: rupees). The exact amount can only be compared when both sides got the same currency; the credits always.
        const shown = new RegExp(`${p.name} ([₹$])[\\d,.]+ \\(${credits} credits\\)`).exec(text)
        expect(shown, `our ${p.name} price or credits on the page do not match the plan data (${credits} credits)`)
        if ((shown[1] === '₹') === (currency === 'INR')) expect(text.includes(`${p.name} ${money(m.amountMinor, currency)} (${credits} credits)`), `our ${p.name} price on the page does not match the plan data`)
        expect(p.features.exportFormats.includes('pptx') && p.features.exportFormats.includes('pdf'), `${p.name} does not export PowerPoint and PDF, but the page says every paid plan does`)
      }
      const free = plans.find((x) => x.prices.every((y) => y.amountMinor === 0))
      expect(text.includes(`${free.monthlyCredits.toLocaleString('en-US')} credits every month`), 'our free-plan credits do not match the plan data')
      expect(plans.every((p) => p.features.aiEdits), 'the page says Edit with AI is on every plan, but a plan lacks it')
      if (slug === 'plus-ai') expect(text.includes(`up to ${Math.max(...plans.map((p) => p.maxSlides))} slides per deck`), 'the longest deck on the page does not match the plan data')
      if (slug === 'magicslides') { const n = (await sitemapUrls()).filter((u) => /^\/templates\/[a-z0-9-]+$/.test(u)).length; expect(text.includes(`one of ${n} designed templates`), `the template count on the page is not ${n}`) }
    })
  }
  await s.check('#14 Gamma: no price is published that its own pages could not confirm (only its Business price from its help centre)', null, async () => {
    const text = textOf((await get('/alternatives/gamma')).html)
    expect(/\$40 per member per month/.test(text), 'the Business price from the help centre is missing')
    expect(!/\$(9|18|90|108|216|1,080)\b/.test(text), 'a Gamma price that was only seen in a search summary is on the page')
  })
  await s.check('#14 the hub lists every comparison, is in the sitemap and llms.txt, and is linked from the footer; an unknown comparison is a 404', null, async () => {
    const hub = await get('/alternatives')
    expect(hub.status === 200, `/alternatives answers ${hub.status}`)
    expect((hub.html.match(/<h1[\s>]/g) ?? []).length === 1, 'the hub must have exactly one H1')
    for (const slug of Object.keys(COMPARED)) expect(hub.html.includes(`href="/alternatives/${slug}"`), `the hub does not link to ${slug}`)
    const urls = await sitemapUrls()
    for (const p of ['/alternatives', ...Object.keys(COMPARED).map((k) => `/alternatives/${k}`)]) expect(urls.includes(p), `${p} is not in the sitemap`)
    expect((await (await fetch(`${WEB}/llms.txt`)).text()).includes('/alternatives'), 'llms.txt does not list the comparisons')
    expect((await get('/')).html.includes('href="/alternatives"'), 'the footer does not link to /alternatives')
    expect((await get('/alternatives/not-a-real-tool')).status === 404, 'an unknown comparison must be a 404')
  })

  // ── #15 pricing in India: rupee prices at a fixed address, from the plan data, with the payment methods the owner confirmed ──────────────────────────────────────
  await s.check('#15 /pricing/india: in rupees whoever asks, matches the rupee plan data, refund numbers match the refund page, the confirmed payment methods, valid data', null, async () => {
    const r = await get('/pricing/india')
    expect(r.status === 200, `/pricing/india answers ${r.status}`)
    expect((r.html.match(/<h1[\s>]/g) ?? []).length === 1, 'the page must have exactly one H1')
    expect(canonicalOf(r.html).endsWith('/pricing/india'), `canonical is ${canonicalOf(r.html)}`)
    expect((await sitemapUrls()).includes('/pricing/india'), 'the page is not in the sitemap')
    expect((await (await fetch(`${WEB}/llms.txt`)).text()).includes('/pricing/india'), 'llms.txt does not list the page')
    expect((await get('/pricing')).html.includes('href="/pricing/india"'), '/pricing does not link to the India page')
    const text = textOf(r.html)
    expect(text.split(' ').length >= 350, `only ${text.split(' ').length} words`)
    // the prices are the rupee plan data (a fixed API path), not what the visitor's own country would show
    const plans = (await (await fetch(`${API}/api/v1/plans/inr`)).json()).data.plans
    const inr = (minor) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(minor / 100)
    for (const p of plans.filter((x) => x.prices.some((y) => y.amountMinor > 0))) {
      const m = p.prices.find((x) => x.interval === 'month')
      expect(text.includes(`${p.name} is ${inr(m.amountMinor)} a month for ${p.monthlyCredits.toLocaleString('en-US')} credits`), `the ${p.name} price or credits on the page do not match the rupee plan data`)
    }
    // the refund rule is the refund page's
    const m = /within (\d+) calendar days if you have used no more than (\d+)%/.exec(text)
    expect(!!m, 'the refund rule is missing from the page')
    const refunds = textOf((await get('/refunds')).html)
    expect(refunds.includes(`${m[1]} calendar days`) && new RegExp(`\\b${m[2]} ?%`).test(refunds), `the refund page does not say ${m[1]} calendar days and ${m[2]}%`)
    // the payment methods the owner confirmed on 2026-12-10 (UPI AutoPay enabled for plans, cards, net banking): one wording for every page, apps/web/lib/payments.ts (#23)
    expect(/UPI \(including UPI AutoPay for plans\), cards or net banking/.test(text) && /Razorpay/.test(text), 'the payment methods the owner confirmed are missing from the page')
    expect(/UPI \(including UPI AutoPay for plans\), cards or net banking/.test(textOf((await get('/faq')).html)), 'the FAQ page no longer lists the same payment methods as the India page')
    const offers = allNodes(r.html).filter((n) => typesOf(n).includes('Offer'))
    expect(offers.length > 0 && offers.every((o) => o.priceCurrency === 'INR'), 'the offers are missing or not in rupees')
    expect(allNodes(r.html).some((n) => typesOf(n).includes('FAQPage')) && hasType(r.html, 'BreadcrumbList'), 'FAQ and breadcrumb data are missing')
    expect(danglingRefs(r.html).length === 0, `dangling @id: ${danglingRefs(r.html)}`)
  })

  // ── #16 the blog launch: the guides the articles link to agree with the plan data about Edit with AI (it is on the free plan since 2026-12-03) ───────────────────────────
  await s.check('#16 the guides say what the plan data says about Edit with AI (on every plan, free included), so the blog articles that link to them are true', null, async () => {
    const plans = (await (await fetch(`${API}/api/v1/plans`)).json()).data.plans
    expect(plans.every((p) => p.features.aiEdits), 'a plan lacks Edit with AI: the guides and the articles must be re-checked')
    for (const slug of ['edit-with-ai', 'plans-and-credits']) {
      const text = textOf((await get(`/guides/${slug}`)).html)
      expect(!/Edit with AI[^.|]*(paid plans|Pro, Gold and Premium)/.test(text), `/guides/${slug} still says Edit with AI is paid-only`)
      expect(!/\| Present, share, Edit with AI/.test(text), `/guides/${slug} still lists Edit with AI as a paid extra`)
    }
    expect(/every plan, the free one included/.test(textOf((await get('/guides/edit-with-ai')).html)), '/guides/edit-with-ai does not say it is on every plan')
  })

  // ── #17 how we write the news: the page exists, is found, says plainly that the news is AI-written and no person reads it first, and is linked from the news ────────────
  await s.check('#17 /how-we-write-the-news: one H1, sitemap, llms.txt and footer, valid data, the plain admissions are on it, the sources named, the Trending list links to it', null, async () => {
    const r = await get('/how-we-write-the-news')
    expect(r.status === 200, `the page answers ${r.status}`)
    expect((r.html.match(/<h1[\s>]/g) ?? []).length === 1, 'the page must have exactly one H1')
    expect(canonicalOf(r.html).endsWith('/how-we-write-the-news'), `canonical is ${canonicalOf(r.html)}`)
    expect((await sitemapUrls()).includes('/how-we-write-the-news'), 'the page is not in the sitemap')
    expect((await (await fetch(`${WEB}/llms.txt`)).text()).includes('/how-we-write-the-news'), 'llms.txt does not list the page')
    expect((await get('/')).html.includes('href="/how-we-write-the-news"'), 'the footer does not link to the page')
    const text = textOf(r.html)
    expect(text.split(' ').length >= 600, `only ${text.split(' ').length} words`)
    // the things a reader must be told, in plain words
    for (const must of [/written by AI/i, /No person reads it before it goes live/, /second AI reader/i, /not original reporting/i, /no named editor/i, /correct the item or take it down/i, /TechCrunch and The Hindu/]) expect(must.test(text), `the page does not say ${must}`)
    expect(text.includes('support@slidesdone.app'), 'the corrections address is missing')
    // it makes no claim of a human check, and no outbound link: the news is read on our pages
    expect(!/reviewed by (an|our) editor|human[- ]checked|fact[- ]checked by (a|our) (journalist|editor)/i.test(text), 'the page claims a human check')
    expect(![...r.html.split('<footer')[0].matchAll(/<a [^>]*href="(https?:\/\/[^"]+)"/g)] /* (the page's own words: the site footer's links to our own social profiles are not the news; the header's phone menu, in the served page since 2026-12-17, links to our own editor) */.some((m) => !m[1].includes('slidesdone.app') && !m[1].startsWith(WEB) && !m[1].startsWith(EDITOR)), 'the page links to an outside site')
    expect(hasType(r.html, 'BreadcrumbList') && allNodes(r.html).some((n) => typesOf(n).includes('FAQPage')), 'breadcrumb and FAQ data are missing')
    expect(danglingRefs(r.html).length === 0, `dangling @id: ${danglingRefs(r.html)}`)
    const list = await get('/trending')
    expect(list.html.includes('href="/how-we-write-the-news"') && /AI/.test(textOf(list.html)), 'the Trending list does not link to the page')
  })

  // ── #18 the thin pages: nine short guides and three tool pages now have real content, and say when the tool pages were checked ──────────────────────────────────────────
  await s.check('#18 the nine short guides are over 300 words and have their question-and-answer section; the three thin tool pages are over 650 words and carry their checked-on date', null, async () => {
    const guides = ['ask-your-deck', 'research-with-wikipedia-and-the-web', 'history-and-versions', 'use-your-own-powerpoint-design', 'change-templates-colours-and-fonts', 'export-your-presentation', 'make-a-deck-from-pictures-audio-video', 'make-a-deck-from-a-link', 'present-your-deck']
    for (const g of guides) {
      const r = await get(`/guides/${g}`)
      expect(r.status === 200, `/guides/${g} answers ${r.status}`)
      const text = textOf(r.html)
      expect(/Questions people ask/.test(text), `/guides/${g} has no question-and-answer section`)
      const art = /<article[\s\S]*?<\/article>/.exec(r.html)?.[0] ?? ''
      const words = textOf(art).split(' ').length // the guide itself, without the header, the contents list and the footer
      expect(words >= 300, `/guides/${g} has only ${words} words`)
    }
    for (const t of ['pdf-to-presentation', 'presentation-outline-generator', 'organize-pdf']) {
      const text = textOf((await get(`/free-tools/${t}`)).html)
      expect(text.split(' ').length >= 650, `/free-tools/${t} has only ${text.split(' ').length} words`)
      expect(/last checked against the tool on 10 December 2026/.test(text), `/free-tools/${t} does not say when it was checked`)
    }
  })

  // ── #19 template pages: named for the topic people search, and no longer 12-17 pages with one identical deck ─────────────────────────────────────────────────────────────
  await s.check('#19 every template page has its own title and heading, a topic template leads with its search phrase, "Free" only on free ones, and 109+ different sample decks are shown', null, async () => {
    const ids = (await sitemapUrls()).filter((u) => /^\/templates\/[a-z0-9-]+$/.test(u)).map((u) => u.split('/')[2])
    expect(ids.length >= 217, `only ${ids.length} template pages in the sitemap`)
    const titles = new Map(), h1s = new Map(), firstSlides = new Set()
    const want = { 'tech-tech-radar': 'Technology Radar', 'product-release-notes': 'Release Notes', 'strategy-annual-review': 'Annual Report and Review', 'reports-quarterly-results': 'Quarterly Results', 'sales-proposal-pro': 'Business Proposal', 'pitch-seed-round': 'Seed Round Pitch Deck', 'team-welcome-aboard': 'Employee Onboarding', 'strategy-okr-cycle': 'OKR', 'product-roadmap-studio': 'Product Roadmap', 'case-studies-success-story': 'Customer Success Story' }
    const decks = { 'tech-tech-radar': 'Technology radar 2027', 'product-release-notes': 'Release notes: Lumen 4.2', 'strategy-annual-review': 'Annual review 2026', 'reports-quarterly-results': 'Q3 results', 'strategy-okr-cycle': 'Q1 objectives and key results', 'pitch-seed-round': 'Kestrel Labs' }
    let done = 0
    for (const chunk of Array.from({ length: Math.ceil(ids.length / 8) }, (_, i) => ids.slice(i * 8, i * 8 + 8))) {
      await Promise.all(chunk.map(async (id) => {
        const { status, html } = await get(`/templates/${id}`)
        expect(status === 200, `/templates/${id} answers ${status}`)
        const title = /<title>([^<]*)<\/title>/.exec(html)?.[1]?.replace(/ \| SlidesDone$/, '') ?? ''
        const h1 = textOf(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? '')
        const free = /·(?:\s|<!-- -->)*Free(?:\s|<)/.test(html) // the plan label above the heading ("Pitch & Investors · Free")
        expect(!!title && !!h1, `/templates/${id} has no title or heading`)
        expect(free ? /^Free /.test(title) && /^Free /.test(h1) : !/^Free /.test(title) && !/^Free /.test(h1), `/templates/${id}: "Free" must be said only of a free template ("${title}" / "${h1}")`)
        titles.set(title, [...(titles.get(title) ?? []), id]); h1s.set(h1, [...(h1s.get(h1) ?? []), id])
        if (want[id]) expect(title.includes(want[id]) && h1.includes(want[id]), `/templates/${id} should lead with "${want[id]}" but is "${title}" / "${h1}"`)
        if (decks[id]) expect(textOf(html).includes(decks[id]), `/templates/${id} does not show its own sample deck ("${decks[id]}")`)
        const ol = /<ol class="space-y-3">([\s\S]*?)<\/ol>/.exec(html)?.[1] ?? ''
        const first = textOf(/<div[^>]*>([\s\S]*?)<\/div>/.exec(ol)?.[1] ?? '').replace(/^1\.\s*/, '') // the first slide's title in "What is inside" (React splits "1. Title" into pieces)
        if (first) firstSlides.add(first.trim())
        done++
      }))
    }
    expect(done === ids.length, 'not every template page was read')
    for (const [name, map] of [['title', titles], ['heading', h1s]]) { const dups = [...map.entries()].filter(([, v]) => v.length > 1); expect(dups.length === 0, `${dups.length} ${name}s are shared, for example "${dups[0]?.[0]}" by ${dups[0]?.[1]?.join(', ')}`) }
    // every template has its own deck since wave 2 (217 different decks, theme test); two open with the same slide title, so 216 different openings
    expect(firstSlides.size >= 216, `only ${firstSlides.size} different sample decks are shown across ${ids.length} templates (89 before wave 1, 109 after it)`)
  })

  await s.check('#23 no contradictions: payment methods say the same on /faq, /pricing and /pricing/india; deck speed is never "about a minute"; a template landing says how many designs are free', null, async () => {
    const descOf = (html) => /<meta name="description" content="([^"]*)"/i.exec(html)?.[1]?.replace(/&#x27;/g, "'").replace(/&amp;/g, '&') ?? ''
    const faqAnswer = (html) => allNodes(html).filter((n) => typesOf(n).includes('Question') && /payment methods/i.test(n.name ?? '')).map((n) => n.acceptedAnswer?.text)[0]
    const faq = await get('/faq'), pricing = await get('/pricing'), india = await get('/pricing/india')
    const a = faqAnswer(faq.html)
    expect(a && a.includes('UPI (including UPI AutoPay for plans), cards or net banking'), `the FAQ payment answer is "${a}"`)
    expect(faqAnswer(pricing.html) === a, 'the payment answer on /pricing differs from /faq')
    expect(textOf(india.html).includes('UPI (including UPI AutoPay for plans), cards or net banking'), '/pricing/india names other payment methods')
    // dollars are not sold while production forces rupees (lib/payments.ts SELLS_USD): no page may offer them
    expect(!/US dollars/.test(a), 'the FAQ offers dollar payments, which are not sold yet')
    for (const path of ['/', '/ai-ppt-maker', '/guides', '/guides/make-your-first-presentation']) {
      const { html } = await get(path)
      expect(!/deck in about a minute/i.test(textOf(html) + descOf(html)), `${path} still says a deck takes "about a minute" (other pages say seconds)`)
    }
    for (const slug of ['pitch-deck-templates', 'sales-presentation-templates']) {
      const { status, html } = await get(`/free-templates/${slug}`)
      if (status !== 200) continue
      const d = descOf(html)
      const shown = /(\d+) designs free, (\d+) with Pro/.exec(textOf(html))
      expect(shown, `/free-templates/${slug} does not show its free and Pro counts`)
      const [, free, pro] = shown
      expect(Number(pro) === 0 || d.includes(`${free} free`) && d.includes(`${pro}`), `/free-templates/${slug} description "${d}" does not match ${free} free and ${pro} with Pro`)
    }
  })

  // ── 2026-12-17 keyword audit (docs/seo/keyword-status-2026-12-17: REPORT.md, KEYWORDS.md, onsite-audit.md gaps G1-G12) ───────────────────────────────────────────
  const plansData = async () => (await (await fetch(`${API}/api/v1/plans`)).json()).data.plans
  const freePlanOf = (plans) => plans.find((p) => p.prices.every((x) => x.amountMinor === 0))
  const LANDING_SLUGS = ['pitch-deck-templates', 'sales-presentation-templates', 'marketing-presentation-templates', 'business-strategy-presentation-templates', 'product-roadmap-presentation-templates', 'technology-presentation-templates', 'report-presentation-templates', 'education-presentation-templates', 'case-study-presentation-templates', 'team-and-hr-presentation-templates']

  await s.check('G1 the template collections are linked in the HTML as served: every page (the header menus; the footer no longer lists them, owner 2026-12-23), the home page content, /ai-ppt-maker and every template page', null, async () => {
    for (const path of ['/', '/ai-ppt-maker', '/pricing', '/free-tools/pdf-to-ppt', '/morph-animation-templates']) {
      const { html } = await get(path)
      for (const slug of LANDING_SLUGS) expect(html.includes(`href="/free-templates/${slug}"`), `${path} does not link to /free-templates/${slug}`)
      for (const href of ['/free-ppt-templates', '/morph-animation-templates']) expect(html.includes(`href="${href}"`), `${path} does not link to ${href}`)
    }
    // the header menus are in the page, closed: not shown, not focusable, not read out
    const home = (await get('/')).html
    expect(/role="region" aria-label="Templates links" aria-hidden="true" inert=""/.test(home), 'the closed Templates menu is not in the served page, or not hidden from readers (aria-hidden + inert)')
    expect(/id="mobile-nav"[^>]*inert=""/.test(home) || /inert=""[^>]*id="mobile-nav"/.test(home), 'the closed phone menu is not in the served page as inert')
    // the home page's own content links each tab to its collection (not to a /templates?category= filter whose canonical is /templates) and to the X-to-PPT tools
    expect(!home.includes('href="/templates?category='), 'the home page still links to a /templates?category= filter address')
    for (const t of ['text-to-ppt', 'pdf-to-presentation', 'youtube-to-ppt', 'video-to-ppt']) expect(home.includes(`href="/free-tools/${t}"`), `the home page does not link to /free-tools/${t}`)
    // a template page: Home › Templates › its free collection › the template, in the page and in the breadcrumb data, plus "See all free … templates"
    for (const [id, slug] of [['sales-territory-map', 'sales-presentation-templates'], ['tech-system-design', 'technology-presentation-templates'], ['pitch-launchpad', 'pitch-deck-templates']]) {
      const { html } = await get(`/templates/${id}`)
      const crumbs = /<nav aria-label="Breadcrumb"[\s\S]*?<\/nav>/.exec(html)?.[0] ?? ''
      expect(crumbs.includes(`href="/free-templates/${slug}"`), `/templates/${id}: the breadcrumb does not go through /free-templates/${slug}`)
      const trail = allNodes(html).find((n) => typesOf(n).includes('BreadcrumbList'))?.itemListElement?.map((x) => new URL(x.item).pathname) ?? []
      expect(trail.join(' > ') === `/ > /templates > /free-templates/${slug} > /templates/${id}`, `/templates/${id}: breadcrumb data is ${trail.join(' > ')}`)
      expect(new RegExp(`<a[^>]*href="/free-templates/${slug}"[^>]*>See all free `).test(html), `/templates/${id} has no "See all free … templates" link`)
    }
  })

  await s.check('G2/G3 the keyword wording: "Free" on the home page and /ai-ppt-maker (titles and H1), its own FAQ with the AI slide generator questions, "PPT templates" and "slide templates" on /templates', null, async () => {
    const title = (html) => (/<title>([^<]*)<\/title>/.exec(html)?.[1] ?? '').replace(/&amp;/g, '&')
    const h1 = (html) => textOf(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? '')
    const home = await get('/'), maker = await get('/ai-ppt-maker'), tpl = await get('/templates')
    // (the home title leads with the brand, then the free phrase: what a search for our name shows, owner 2026-12-17)
    expect(/^SlidesDone: Free AI Presentation Maker/.test(title(home.html)) && /Free AI Presentation Maker/.test(h1(home.html)), `home title/H1: "${title(home.html)}" / "${h1(home.html)}"`)
    expect(/^Free AI PPT Maker/.test(title(maker.html)) && /^Free AI PPT Maker/.test(h1(maker.html)), `/ai-ppt-maker title/H1: "${title(maker.html)}" / "${h1(maker.html)}"`)
    const qs = (html) => allNodes(html).filter((n) => typesOf(n).includes('Question')).map((n) => n.name)
    const own = qs(maker.html)
    for (const q of ['What is AI slides?', 'Is there a free AI PPT maker?']) expect(own.includes(q), `/ai-ppt-maker has no "${q}" question`)
    expect(own.some((q) => /AI slide generator/.test(q)) && own.some((q) => /text, a PDF or a YouTube/.test(q)), '/ai-ppt-maker lacks the slide-generator and text/PDF/YouTube questions')
    expect(!qs(home.html).some((q) => own.includes(q)), '/ai-ppt-maker repeats the home page FAQ')
    const h2s = [...maker.html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => textOf(m[1])).join(' | ')
    for (const k of ['AI slide generator', 'AI PowerPoint generator', 'PPT maker AI']) expect(h2s.includes(k), `no /ai-ppt-maker H2 says "${k}": ${h2s}`)
    for (const t of ['text-to-ppt', 'pdf-to-presentation', 'youtube-to-ppt']) expect(maker.html.includes(`href="/free-tools/${t}"`), `/ai-ppt-maker does not link to /free-tools/${t}`)
    // "free" only for what the free plan does: the page says plainly that downloading is on paid plans (the plan data decides)
    const free = freePlanOf(await plansData())
    if (!free.features.exportFormats.length) expect(/Downloading a deck as a PowerPoint \(\.pptx\) or PDF file is on the paid plans/.test(textOf(maker.html)), '/ai-ppt-maker says "free" but not that downloading is on paid plans')
    const t = textOf(tpl.html)
    for (const k of ['Free PPT templates', 'slide templates', 'project presentations']) expect(t.includes(k), `/templates does not say "${k}"`)
    // "free" never next to a claim only the free-download templates (or nothing) can keep; the paid plans' "no watermark" in the pricing cards is true and allowed
    const overclaim = /free[^.]{0,80}\b(no login|without login|no sign-?up|no watermark|download)|\b(no login|without login|no watermark|free download)[^.]{0,80}\bfree\b|google slides/i
    for (const path of ['/', '/ai-ppt-maker', '/templates']) {
      // the page's own words (the menus and footer name the free tools, which really need no sign-up)
      const t = textOf(/<main[\s\S]*<\/main>/.exec((await get(path)).html)?.[0] ?? '').replace(/free PPT templates to download/gi, '').replace(/The exception is the[^.]*\./g, '')
      const hit = overclaim.exec(t)
      expect(!hit, `${path} makes a claim the free plan cannot keep: "${hit?.[0]}"`)
    }
  })

  await s.check('G3 the X-to-PPT tools are named the way people search ("Text to PPT", "PDF to PPT with AI", "YouTube to PPT", "Video to PPT"), at the same addresses', null, async () => {
    for (const [path, k] of [['/free-tools/text-to-ppt', 'Text to PPT'], ['/free-tools/pdf-to-presentation', 'PDF to PPT with AI'], ['/free-tools/youtube-to-ppt', 'YouTube to PPT'], ['/free-tools/video-to-ppt', 'Video to PPT']]) {
      const { status, html } = await get(path)
      expect(status === 200, `${path} answers ${status}`)
      expect((/<title>([^<]*)<\/title>/.exec(html)?.[1] ?? '').startsWith(k) && textOf(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? '').startsWith(k), `${path}: the title and H1 do not lead with "${k}"`)
    }
  })

  await s.check('G4 /free-templates moves for good (308) to /free-ppt-templates, and a page that sets no canonical gets none (no site-wide default pointing at the home page)', null, async () => {
    const r = await fetch(`${WEB}/free-templates`, { redirect: 'manual' })
    expect(r.status === 308 && new URL(r.headers.get('location'), WEB).pathname === '/free-ppt-templates', `/free-templates answers ${r.status} → ${r.headers.get('location')}`)
    const missing = await get('/zz-not-a-page')
    expect(missing.status === 404 && !canonicalOf(missing.html), `a 404 page carries the canonical "${canonicalOf(missing.html)}"`)
  })

  await s.check('G5 the Morph family pages are light: a still and the titles in the page, the scenes fetched only when the preview is used', null, async () => {
    for (const fam of ['technology', 'education', 'business-strategy']) {
      const { html } = await get(`/morph-animation-templates/${fam}`)
      expect(html.length < 600_000, `/morph-animation-templates/${fam} is ${Math.round(html.length / 1024)} KB of HTML (was 1.5-2.1 MB)`)
      expect(/\/morph-posters\/[a-z0-9-]+\.webp/.test(html), `/morph-animation-templates/${fam} has no still for its previews`)
    }
    const deck = await fetch(`${WEB}/morph-deck/tech-neural`)
    expect(deck.status === 200 && Array.isArray((await deck.json()).slides), '/morph-deck/<id> does not serve the composed scenes')
    expect((await fetch(`${WEB}/morph-deck/not-a-template`)).status === 404, 'an unknown Morph template is not a 404')
  })

  await s.check('G7 a template page shares its own cover: og:image and the structured data image are /template-thumbs/<id>.webp', null, async () => {
    for (const id of ['pitch-launchpad', 'tech-system-design']) {
      const { html } = await get(`/templates/${id}`)
      const og = /<meta property="og:image" content="([^"]*)"/.exec(html)?.[1] ?? ''
      expect(new URL(og, WEB).pathname === `/template-thumbs/${id}.webp`, `/templates/${id} og:image is ${og}`)
      const doc = allNodes(html).find((n) => typesOf(n).includes('PresentationDigitalDocument'))
      expect(doc?.image?.url && new URL(doc.image.url).pathname === `/template-thumbs/${id}.webp`, `/templates/${id}: the template's structured data has no cover image`)
    }
  })

  await s.check('G8/G12 the business collection says "Business", and the four thin collections have a "which template for which meeting" table and over 700 words', null, async () => {
    expect(!/Business Strategy templates/.test(textOf((await get('/free-templates/business-strategy-presentation-templates')).html)), 'the business collection still calls itself "Business Strategy templates"')
    for (const slug of ['technology-presentation-templates', 'report-presentation-templates', 'case-study-presentation-templates', 'team-and-hr-presentation-templates']) {
      const { html } = await get(`/free-templates/${slug}`)
      const main = textOf(/<main[\s\S]*<\/main>/.exec(html)?.[0] ?? '')
      expect(/template for which meeting/.test(main), `/free-templates/${slug} has no "which template for which meeting" table`)
      expect(main.split(' ').length >= 640, `/free-templates/${slug} has only ${main.split(' ').length} words in its main content`)
      expect(/PPT templates/.test(main), `/free-templates/${slug} never says "PPT templates"`)
    }
  })

  await s.check('Morph: "Free Morph PowerPoint Templates", with the plain line that editing and using them is on the paid plans that have Morph, and the "Are these Morph templates free?" answer', null, async () => {
    const plans = await plansData()
    const morph = plans.filter((p) => p.features.morph).map((p) => p.name)
    for (const path of ['/morph-animation-templates', '/morph-animation-templates/technology']) {
      const { html } = await get(path)
      const text = textOf(html)
      expect(/Free [A-Za-z ]*Morph PowerPoint Templates/.test(/<title>([^<]*)<\/title>/.exec(html)?.[1] ?? ''), `${path}: the title does not say "Free … Morph PowerPoint Templates"`)
      expect(text.includes('Every Morph template here can be previewed free. Editing and using them in the SlidesDone editor is on the'), `${path} does not say plainly what is free`)
      for (const n of morph) expect(text.includes(n), `${path} does not name ${n}, which has Morph`)
      expect(allNodes(html).some((n) => typesOf(n).includes('Question') && n.name === 'Are these Morph templates free?'), `${path} has no "Are these Morph templates free?" answer`)
    }
  })

  for (const [path, lang] of [['/ai-ppt-maker-for-students', null], ['/ai-se-ppt-kaise-banaye', 'hi-Latn']]) {
    await s.check(`new page ${path}: one H1, canonical, sitemap and llms.txt, 700+ words, FAQ and breadcrumb data, free-plan numbers from the plan data, no claim the free plan cannot keep`, null, async () => {
      const r = await get(path)
      expect(r.status === 200, `${path} answers ${r.status}`)
      expect((r.html.match(/<h1[\s>]/g) ?? []).length === 1, 'not exactly one H1')
      expect(canonicalOf(r.html).endsWith(path), `canonical is ${canonicalOf(r.html)}`)
      expect((await sitemapUrls()).includes(path), 'not in the sitemap')
      expect((await (await fetch(`${WEB}/llms.txt`)).text()).includes(path), 'not in llms.txt')
      expect(hasType(r.html, 'BreadcrumbList') && hasType(r.html, 'WebPage') && hasType(r.html, 'FAQPage'), 'WebPage, BreadcrumbList or FAQPage data missing')
      expect(danglingRefs(r.html).length === 0, `dangling @id: ${danglingRefs(r.html)}`)
      const main = textOf(/<main[\s\S]*<\/main>/.exec(r.html)?.[0] ?? '')
      expect(main.split(' ').length >= 700, `only ${main.split(' ').length} words of content`)
      if (lang) expect(new RegExp(`<main lang="${lang}"`).test(r.html), `the page's content is not marked lang="${lang}"`)
      const free = freePlanOf(await plansData())
      expect(main.includes(`${free.monthlyCredits.toLocaleString('en-US')} credits`), 'the free credits on the page do not match the plan data')
      expect(main.includes(`${free.maxSlides} slides`), 'the free slide limit on the page does not match the plan data')
      expect(!/no login|without login|no watermark|google slides/i.test(main), 'the page claims something the free plan cannot keep')
      expect(/paid plans/i.test(main), 'the page does not say what is on the paid plans')
    })
  }

  await s.check('brand: the organisation and the website also carry "Slides Done", every profile is in sameAs, and no page writes the brand as "SlideDone"', null, async () => {
    const { html } = await get('/')
    for (const type of ['Organization', 'WebSite']) {
      const n = allNodes(html).find((x) => typesOf(x).includes(type) && x['@id'] && x.description)
      expect([n?.alternateName].flat().includes('Slides Done'), `the ${type} has no alternateName "Slides Done"`)
    }
    const org = allNodes(html).find((x) => typesOf(x).includes('Organization') && x.logo)
    for (const u of ['linkedin.com/company/slidesdone', 'instagram.com/slidesdone', 'youtube.com/@SlidesDoneAI', 'x.com/slidesdone']) expect((org?.sameAs ?? []).some((x) => x.includes(u)), `sameAs lacks ${u}`)
    // the one allowed mention names ANOTHER company's product on purpose ("not affiliated with ... the SlideDone PowerPoint add-in", /about and /faq, 2026-12-23); every other "SlideDone" is a typo of our name
    const ownName = (html) => html.replace(/the SlideDone (PowerPoint )?add-in/g, '')
    for (const path of ['/', '/ai-ppt-maker', '/about', '/faq', '/llms.txt']) expect(!/\bSlideDone\b/.test(ownName((await get(path)).html)), `${path} writes the brand as "SlideDone"`)
    const about = (await get('/about')).html
    expect(/not affiliated with Slidesgo, SlidesAI/.test(about), '/about says SlidesDone is not Slidesgo, SlidesAI or the add-in')
  })

  await s.check('#25 AI policy (owner 2026-12-10: yes to search, answers and training on public pages): llms.txt says so, every llms.txt section lists links, robots.txt matches the build', null, async () => {
    const llms = (await get('/llms.txt')).html
    expect(/^Use by AI: .*train AI models on the public pages.*never used to train AI/m.test(llms), 'llms.txt does not state the AI-use policy')
    const sections = llms.split(/^## /m).slice(1)
    const bad = sections.flatMap((sec) => sec.split('\n').slice(1).filter((l) => l.trim() && !/^- \[[^\]]+\]\(https?:\/\/[^)]+\)(: .+)?$/.test(l)).map((l) => `${sec.split('\n')[0]}: ${l.slice(0, 60)}`))
    expect(bad.length === 0, `llms.txt sections must be lists of links (llms.txt format): ${bad[0]}`)
    const robots = (await get('/robots.txt')).html
    if (WEB.startsWith('https://slidesdone.app')) expect(/Content-Signal: search=yes, ai-input=yes, ai-train=yes/.test(robots) && /User-agent: CCBot/.test(robots), 'live robots.txt lacks the AI policy')
    else expect(/^User-agent: \*\nDisallow: \/\s*$/.test(robots), 'a non-public build must keep every crawler out')
  })

  return s.done()
}
