import { readFileSync } from 'node:fs'
import { eq } from 'drizzle-orm'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db/index.ts'
import { newsRun, post } from '../db/schema.ts'
import { runNewsDesk, indiaDay, type DeskDeps } from './desk.ts'
import { audienceFit, freshness, repeatsRecent, similarity, weigh } from './rank.ts'
import { parseFeed, parseNewsOutlets, parseTrends } from './rss.ts'
import { isTime } from './schedule.ts'
import { keywords, searchHit } from './signals.ts'
import { NEWS_SOURCES } from './sources.ts'
import { previewOf, youtubeId } from './unfurl.ts'
import { longestSharedRun, maskNames, problemWith, writeNews, type NewsOutput } from './write.ts'
import { gateway } from '../ai/gateway.ts'
import { adminRow, publicCard, publicFull, type PostRow } from '../content/posts.ts'

const TC = NEWS_SOURCES[0]!, HINDU = NEWS_SOURCES[1]!
const NOW = new Date('2026-12-09T06:00:00Z')
const rfc = (hoursAgo: number) => new Date(NOW.getTime() - hoursAgo * 3_600_000).toUTCString().replace('GMT', '+0000')

const tcFeed = (items: { title: string; slug: string; desc: string; ago: number }[]) =>
  `<?xml version="1.0"?><rss><channel>${items.map((i) => `<item><title>${i.title}</title><link>https://techcrunch.com/2026/12/09/${i.slug}/</link><pubDate>${rfc(i.ago)}</pubDate><category><![CDATA[AI]]></category><description><![CDATA[${i.desc}]]></description></item>`).join('')}</channel></rss>`
const hinduFeed = (items: { title: string; id: string; desc: string; ago: number; img?: string }[]) =>
  `<?xml version="1.0"?><rss><channel>${items.map((i) => `<item><title><![CDATA[${i.title}]]></title><description><![CDATA[${i.desc}]]></description><link><![CDATA[https://www.thehindu.com/sci-tech/technology/${i.id}.ece]]></link><category><![CDATA[Gadgets]]></category><pubDate><![CDATA[${rfc(i.ago)}]]></pubDate>${i.img ? `<media:content height="675" medium="image" url="${i.img}" width="1200"/>` : ''}</item>`).join('')}</channel></rss>`

describe('feeds', () => {
  it('reads an RSS item: title, https link, excerpt without tags, date, category and the picture the feed names; drops items that are not usable', () => {
    const xml = hinduFeed([{ title: 'Lava &amp; friends launch <b>Bold</b> phone', id: 'a', desc: 'The brand &#8217;s new phone <i>debuts</i>', ago: 2, img: 'https://th-i.thgim.com/p/x.jpeg' }]) + '<item><title>No link</title><pubDate>Wed, 09 Dec 2026 10:00:00 +0000</pubDate></item><item><title>Bad date</title><link>https://techcrunch.com/x</link><pubDate>soon</pubDate></item><item><title>Insecure</title><link>http://techcrunch.com/y</link><pubDate>Wed, 09 Dec 2026 10:00:00 +0000</pubDate></item>'
    const items = parseFeed(xml, HINDU)
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ title: 'Lava & friends launch Bold phone', url: 'https://www.thehindu.com/sci-tech/technology/a.ece', category: 'Gadgets', imageUrl: 'https://th-i.thgim.com/p/x.jpeg', position: 0, source: 'thehindu' })
    expect(items[0]!.excerpt).toBe('The brand ’s new phone debuts')
  })
  it('reads Google Trends and Google News results', () => {
    expect(parseTrends('<item><title>openai gpt</title><ht:approx_traffic>200+</ht:approx_traffic></item><item><title>big</title><ht:approx_traffic>1M+</ht:approx_traffic></item>')).toEqual([{ term: 'openai gpt', traffic: 200 }, { term: 'big', traffic: 1_000_000 }])
    expect(parseNewsOutlets('<item><source url="x">Wired</source></item><item><source>WIRED</source></item><item><source>Reuters</source></item>').sort()).toEqual(['reuters', 'wired'])
  })
})

describe('what makes a story strong', () => {
  const item = (title: string, position: number, ago: number) => ({ source: 'techcrunch', sourceName: 'TechCrunch', title, url: `https://techcrunch.com/${position}`, excerpt: '', publishedAt: new Date(NOW.getTime() - ago * 3_600_000), category: '', imageUrl: null, position })
  it('fresh beats old; widely covered and discussed beats quiet; a top Google search adds', () => {
    expect(freshness(3)).toBe(1); expect(freshness(12)).toBe(0); expect(freshness(8)).toBeCloseTo(0.5, 1)
    const quiet = weigh(item('Quiet story about robots', 3, 6), { outlets: 1, hnPoints: 0, hnComments: 0, searchTraffic: 0 }, NOW)
    const loud = weigh(item('Loud story about chips', 3, 6), { outlets: 50, hnPoints: 400, hnComments: 200, searchTraffic: 5000 }, NOW)
    expect(loud.score).toBeGreaterThan(quiet.score + 50)
    expect(loud.parts).toMatchObject({ coverage: 35, search: 5 })
    // 80 outlets does not tie with 20 (the scale is logarithmic, not a ceiling at nine)
    const big = weigh(item('Huge story', 3, 6), { outlets: 80, hnPoints: 0, hnComments: 0, searchTraffic: 0 }, NOW), mid = weigh(item('Mid story', 3, 6), { outlets: 20, hnPoints: 0, hnComments: 0, searchTraffic: 0 }, NOW)
    expect(big.parts.coverage).toBeGreaterThan(mid.parts.coverage + 8)
    expect(weigh(item('Old', 0, 20), { outlets: 1, hnPoints: 0, hnComments: 0, searchTraffic: 0 }, NOW).score).toBeLessThan(quiet.score)
  })
  it('the audience: IT, business and AI stories fit the readers we want to convert; a plain gadget launch does not', () => {
    const f = (title: string, excerpt = '', category = '') => audienceFit({ title, excerpt, category })
    expect(f('Anthropic and Google sign a huge compute deal for new data centers', 'The agreement covers several gigawatts of capacity.')).toBe(20)
    expect(f('Microsoft calls for AI laws, warning that agents are slipping out of human control')).toBe(20)
    expect(f('U.S. indictment alleges Chinese CEO worked with Megaspeed to divert Nvidia technology')).toBe(20)
    expect(f('A startup raises funding for a new tool', 'Plain text.')).toBe(20)
    expect(f('Cloud outage hits several services')).toBe(12)
    expect(f('OnePlus Pad Go 2r launched in India with in-box stylus', 'The tablet has a 3:2 display and a large battery.')).toBe(0)
    expect(f('New phone with a big battery and a bright display')).toBe(0)
    expect(f('Phone maker adds an AI assistant for enterprise customers')).toBe(14) // a business angle still counts, a little less when it is a gadget story
  })
  it('a Google top search matches only when all its words are in the headline (and single short words never match)', () => {
    const terms = [{ term: 'openai sora', traffic: 5000 }, { term: 'ai', traffic: 9999 }, { term: 'nvidia', traffic: 100 }]
    expect(searchHit('OpenAI launches Sora 3 for everyone', terms)).toBe(5000)
    expect(searchHit('OpenAI launches a new chip', terms)).toBe(0)
    expect(searchHit('AI is everywhere', terms)).toBe(0)
    expect(searchHit('Nvidia earnings beat estimates', terms)).toBe(100)
  })
  it('the same story under another headline is recognised; a different story is not', () => {
    expect(similarity('Apple unveils new MacBook Pro with M6 chip', 'Apple unveils the M6 MacBook Pro')).toBeGreaterThan(0.45)
    expect(repeatsRecent('Apple unveils new MacBook Pro with M6 chip', ['Apple unveils the M6 MacBook Pro'])).toBe(true)
    expect(repeatsRecent('Nvidia earnings beat estimates', ['Apple unveils the M6 MacBook Pro'])).toBe(false)
    expect(keywords('The new iPhone’s battery says Apple')).toEqual(['iphone', 'battery', 'apple'])
  })
  it('the item goes out from 8:00 am India time (02:30 UTC)', () => {
    expect(isTime(new Date('2026-12-09T02:29:00Z'))).toBe(false)
    expect(isTime(new Date('2026-12-09T02:30:00Z'))).toBe(true)
    expect(indiaDay(new Date('2026-12-09T20:00:00Z'))).toBe('2026-12-10')
  })
  it('a new India day does NOT start the item at midnight: the time check and the day are both India\'s (bug seen live: items went out at ~00:10 India time)', () => {
    // 00:08 India time on 13 Dec = 18:38 UTC on 12 Dec, when the live desk used to post
    expect(indiaDay(new Date('2026-12-12T18:38:00Z'))).toBe('2026-12-13')
    expect(isTime(new Date('2026-12-12T18:38:00Z'))).toBe(false)
    expect(isTime(new Date('2026-12-13T02:00:00Z'))).toBe(false) // 7:30 am India
    expect(isTime(new Date('2026-12-13T02:30:00Z'))).toBe(true) // 8:00 am India
    expect(isTime(new Date('2026-12-13T18:29:00Z'))).toBe(true) // 11:59 pm India: a server started late still posts that day's item
  })
})

describe('the written item is checked in code, not only asked for', () => {
  const src = { title: 'Realta Fusion clears a key heat threshold on the road to a power plant', excerpt: 'Heat is everything in fusion power, and Realta Fusion recently hit a milestone that will make hotter temperatures easier to attain.' }
  const good: NewsOutput = {
    headline: 'Fusion startup reaches a temperature milestone for its reactor',
    summary: 'TechCrunch reports that Realta Fusion has passed a temperature mark that matters for fusion power. Its team believes the step makes higher temperatures easier to reach later. The report is brief, so details such as the exact figures are left out.',
    keyPoints: ['Realta Fusion reached a new temperature milestone.', 'The company says higher temperatures should now be easier to reach.', 'The report gives few technical details.'],
    background: [
      'Fusion power tries to release energy by forcing light atomic nuclei together, the same process that powers the sun. To make that happen on Earth, the fuel has to be heated until it becomes a plasma, a gas so hot that its atoms are torn apart into charged particles.',
      'Heat matters because nuclei repel each other, and only very fast ones get close enough to fuse. That is why researchers measure progress by how hot and how stable they can keep the plasma, and why every step up in temperature is closely watched.',
      'Holding such a plasma is its own difficulty. No material wall can touch it, so most designs use strong magnetic fields to keep it away from the container. Each design trades simplicity, cost and stability differently, which is why several very different machines are being built in parallel.',
    ],
    terms: [{ term: 'Plasma', meaning: 'A very hot, electrically charged gas in which atoms have lost their electrons, the state in which fusion fuel has to be held.' }],
    why: 'A reminder that energy news also gives presenters fresh material.',
    tags: ['fusion', 'energy'],
  }
  it('accepts clean text', () => expect(problemWith(good, src)).toBeNull())
  it('the summary must name the publisher (the only credit left on the page since 2026-12-13)', () => {
    const unnamed = { ...good, summary: good.summary.replace('TechCrunch reports that Realta', 'Realta') }
    expect(problemWith(unnamed, { ...src, sourceName: 'TechCrunch' })).toMatch(/does not say who reported it: name TechCrunch/)
    expect(problemWith(good, { ...src, sourceName: 'TechCrunch' })).toBeNull()
    expect(problemWith(unnamed, { ...src, sourceName: 'The Hindu' })).toMatch(/name The Hindu/)
  })
  it('refuses a copied headline, a long copied run, an invented number and a link', () => {
    expect(problemWith({ ...good, headline: src.title }, src)).toMatch(/repeats the original/)
    expect(problemWith({ ...good, summary: `${good.summary} Heat is everything in fusion power, and Realta Fusion recently hit a milestone.` }, src)).toMatch(/copies more than five words/)
    expect(problemWith({ ...good, summary: `${good.summary} It reached 150 million degrees.` }, src)).toMatch(/number 150/)
    expect(problemWith({ ...good, why: 'Read more at https://example.com' }, src)).toMatch(/link/)
    expect(longestSharedRun('a b c d e f', 'x c d e f y')).toBe(4)
  })
  it('the same checks cover the background, the key points and the terms (a figure of their own, a copied phrase, too thin)', () => {
    expect(problemWith({ ...good, background: [good.background[0]!, `${good.background[1]} Reactors usually run above 100 million degrees.`] }, src)).toMatch(/number 100.*background must have no figures/)
    expect(problemWith({ ...good, keyPoints: [...good.keyPoints.slice(0, 2), 'Heat is everything in fusion power, and Realta Fusion hit it.'] }, src)).toMatch(/copies more than five words/)
    expect(problemWith({ ...good, terms: [{ term: 'Plasma', meaning: 'See https://example.com for what plasma is in physics books.' }] }, src)).toMatch(/link/)
    expect(problemWith({ ...good, background: ['Short background text that teaches the reader very little about the subject at hand.', 'Another quite short paragraph of general background that says little more than the first one.'] }, src)).toMatch(/background says too little/)
  })
  it('a long product name repeated as it is does not count as copying, an ordinary copied sentence still does', () => {
    const phone = { title: 'Motorola launches Signature 27 with Snapdragon 8 Elite Extreme Gen 6 in India', excerpt: 'The flagship phone brings a bright display and a new camera system for photographers and gamers.' }
    const named: NewsOutput = { ...good, headline: 'Motorola Signature 27 arrives in India with Snapdragon 8 Elite', summary: 'The Hindu reports that the Motorola Signature 27 has gone on sale in India. It is powered by the Snapdragon 8 Elite Extreme Gen 6 processor and aimed at people who care about phone photography and games.' }
    expect(problemWith(named, phone)).toBeNull()
    expect(problemWith({ ...named, summary: `${named.summary} The flagship phone brings a bright display and a new camera system for photographers and gamers.` }, phone)).toMatch(/copies more than five words/)
    expect(maskNames('Snapdragon 8 Elite Extreme Gen 6 is fast')).toBe(' NAME is fast')
  })
  it('a headline a search result would cut, or a first summary sentence too long to be the page description, is sent back with the reason', () => {
    const long = 'Motorola Signature 27 arrives in India with the Snapdragon 8 Elite Extreme Gen 6 chip and a very bright display'
    expect(long.length).toBeGreaterThan(70)
    expect(problemWith({ ...good, headline: long }, src)).toMatch(/headline is \d+ characters; it must be at most 62/)
    const run = 'The report says that a startup has built a reactor that reached a record temperature after years of work, with many partners involved, and that more tests are planned for next year in several countries across the world.'
    expect(problemWith({ ...good, summary: `${run} It was first covered by TechCrunch and later by others.` }, src)).toMatch(/first sentence of the summary is \d+ characters; it must be at most 150/)
    // two short sentences are fine, and so is a headline of 62 characters
    expect(problemWith({ ...good, headline: 'Fusion startup reaches a record reactor temperature milestone' }, src)).toBeNull()
  })
  it('the page text: key points, background, why it matters and words to know, as Markdown', async () => {
    const { renderBody } = await import('./write.ts')
    const md = renderBody(good)
    expect(md).toMatch(/^## The key points\n\n- Realta Fusion reached/)
    expect(md).toContain('## Background\n\nFusion power tries')
    expect(md).toContain('## Why it matters\n\nA reminder that')
    expect(md).toContain('## Words to know\n\n**Plasma**: A very hot')
    expect(renderBody({ ...good, why: '', terms: [] })).not.toMatch(/Why it matters|Words to know/)
  })
  it('a number that IS in the story is allowed', () => {
    expect(problemWith({ ...good, summary: `${good.summary} The company says 2 teams worked on it.` }, { ...src, excerpt: `${src.excerpt} 2 teams worked on it` })).toBeNull()
  })
  it('a second reader checks every claim against the story: an unsupported claim sends the writer back (told which), and a checker that cannot answer means no post', async () => {
    const item = { ...src, source: 'techcrunch', sourceName: 'TechCrunch', url: 'https://techcrunch.com/x', publishedAt: NOW, category: '', imageUrl: null, position: 0 }
    const told: string[] = []
    let checks = 0
    const r = await writeNews(item, { run: async (i) => { told.push(i.system); return good }, verify: async () => ({ unsupported: ++checks === 1 ? ['it says the reactor is finished'] : [] }) })
    expect(r.out?.headline).toBe(good.headline)
    expect(told[1]).toMatch(/previous answer was refused: it says something the story does not support: "it says the reactor is finished"/)
    const down = await writeNews(item, { run: async () => good, verify: async () => { throw new Error('AI down') } })
    expect(down.out).toBeNull()
    expect(down.out === null && down.why).toMatch(/did not answer/)
  })
  it('the instructions ask for attribution and specifics', async () => {
    const seen: string[] = []
    await writeNews({ ...src, source: 'techcrunch', sourceName: 'TechCrunch', url: 'https://techcrunch.com/x', publishedAt: NOW, category: '', imageUrl: null, position: 0 }, { run: async (i) => { seen.push(i.system); return good }, verify: async () => ({ unsupported: [] }) })
    expect(seen[0]).toMatch(/says who reported it/)
    expect(seen[0]).toMatch(/name the company, the product, the people/)
    expect(seen[0]).toMatch(/GENERAL background/)
    expect(seen[0]).toMatch(/Do NOT define everyday words/)
    expect(seen[0]).toMatch(/do not mention presentations, SlidesDone/) // the "why" line stays on the story: tailoring it to the reader's work made the checker refuse it
  })
  it('the writer gets a second try that is told what was wrong, then gives up with the reason', async () => {
    const seen: string[] = []
    const bad = { ...good, headline: src.title }
    const r1 = await writeNews({ ...src, source: 'techcrunch', sourceName: 'TechCrunch', url: 'https://techcrunch.com/x', publishedAt: NOW, category: '', imageUrl: null, position: 0 }, { run: async (i) => { seen.push(i.system); return seen.length === 1 ? bad : good }, verify: async () => ({ unsupported: [] }) })
    expect(r1.out?.headline).toBe(good.headline)
    expect(seen[1]).toMatch(/previous answer was refused: the headline repeats/)
    const r2 = await writeNews({ ...src, source: 'techcrunch', sourceName: 'TechCrunch', url: 'https://techcrunch.com/x', publishedAt: NOW, category: '', imageUrl: null, position: 0 }, { run: async () => bad, verify: async () => ({ unsupported: [] }) })
    expect(r2.out).toBeNull()
  })
})

describe('the preview picture and video of a story', () => {
  const page = (metas: string) => async () => `<html><head>${metas}</head><body>x</body></html>`
  const base = { url: 'https://techcrunch.com/2026/12/09/a/', imageUrl: null }
  it('takes the picture from the story page (only from the publisher\'s picture host) and credits the publisher', async () => {
    const p = await previewOf(base, TC, page('<meta property="og:image" content="https://techcrunch.com/wp-content/uploads/a.jpg?resize=1200,802" />'))
    expect(p).toMatchObject({ image: 'https://techcrunch.com/wp-content/uploads/a.jpg?resize=1200,802', imageCredit: 'Image: TechCrunch', video: null })
    expect((await previewOf(base, TC, page('<meta property="og:image" content="https://evil.example/a.jpg" />'))).image).toBeNull()
    expect((await previewOf(base, TC, page('<meta property="og:image" content="http://techcrunch.com/a.jpg" />'))).image).toBeNull()
  })
  it('uses the picture named in the feed when it is on the publisher\'s host, without opening the page for it', async () => {
    const p = await previewOf({ url: 'https://www.thehindu.com/a.ece', imageUrl: 'https://th-i.thgim.com/p/x.jpeg' }, HINDU, page(''))
    expect(p.image).toBe('https://th-i.thgim.com/p/x.jpeg')
    expect((await previewOf({ url: 'https://www.thehindu.com/a.ece', imageUrl: 'https://tracker.example/x.jpeg' }, HINDU, page(''))).image).toBeNull()
  })
  it('a YouTube video becomes a link, and its thumbnail the picture when the story has none; other video hosts are ignored', async () => {
    const yt = await previewOf(base, TC, page('<meta property="og:video" content="https://www.youtube.com/embed/dQw4w9WgXcQ" />'))
    expect(yt).toMatchObject({ video: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', image: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg', imageCredit: 'Video thumbnail: YouTube' })
    expect((await previewOf(base, TC, page('<meta property="og:video" content="https://cdn.example/clip.mp4" />'))).video).toBeNull()
    expect(youtubeId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
    expect(youtubeId('https://evil.example/watch?v=dQw4w9WgXcQ')).toBeNull()
  })
  it('a page that will not open simply has no preview', async () => {
    expect(await previewOf(base, TC, async () => { throw new Error('HTTP 500') })).toEqual({ image: null, imageCredit: null, video: null })
  })
  it('a story page is only opened on the publisher\'s own host', async () => {
    let opened = false
    await previewOf({ url: 'https://evil.example/a', imageUrl: null }, TC, async () => { opened = true; return '' })
    expect(opened).toBe(false)
  })
})

describe('the daily run', () => {
  const stories = [
    { title: 'Anthropic and Google sign a huge compute deal for new data centers', slug: 'compute-deal', desc: 'The agreement covers several gigawatts of capacity over the next years, according to people familiar with the plan.', ago: 3 },
    { title: 'Small startup launches calendar app for dogs', slug: 'dog-calendar', desc: 'A tiny team shipped a scheduling tool that lets pet owners plan walks, vet visits and feeding times in one place.', ago: 5 },
    { title: 'Best deals on laptops this weekend', slug: 'deals', desc: 'Discounts everywhere.', ago: 1 },
    { title: 'Ancient story nobody wants', slug: 'old', desc: 'Old news from last week.', ago: 80 },
  ]
  /** `shift`: the feeds a number of hours LATER (every story is that much older at the same clock) */
  const router = (over: Partial<Record<string, string | Error>> = {}, shift = 0): DeskDeps['get'] => async (url) => {
    const pick = (k: string, fallback: string) => { const v = over[k]; if (v instanceof Error) throw v; return v ?? fallback }
    if (url.startsWith(TC.feed)) return pick('tc', tcFeed(stories.map((x) => ({ ...x, ago: x.ago - shift }))))
    if (url.startsWith(HINDU.feed)) return pick('hindu', hinduFeed([{ title: 'Lava launches Bold N4 5G phone in India', id: 'lava', desc: 'The homegrown brand debuts a budget phone with a large battery and a built in assistant for everyday tasks.', ago: 4 - shift, img: 'https://th-i.thgim.com/p/lava.jpeg' }]))
    if (url.startsWith('https://news.google.com/rss/search')) return /anthropic/i.test(decodeURIComponent(url)) ? '<rss><channel>' + ['Wired', 'Reuters', 'CNBC', 'Verge', 'Bloomberg'].map((s) => `<item><source>${s}</source></item>`).join('') + '</channel></rss>' : '<rss><channel></channel></rss>'
    if (url.startsWith('https://hn.algolia.com')) return /compute-deal/.test(decodeURIComponent(url)) ? JSON.stringify({ hits: [{ url: 'https://techcrunch.com/2026/12/09/compute-deal/', points: 350, num_comments: 120 }] }) : JSON.stringify({ hits: [] })
    if (url.startsWith('https://trends.google.com')) return '<rss><channel><item><title>anthropic google</title><ht:approx_traffic>20K+</ht:approx_traffic></item></channel></rss>'
    if (url.startsWith('https://techcrunch.com/2026')) return '<html><head><meta property="og:image" content="https://techcrunch.com/wp-content/uploads/deal.jpg" /><meta property="og:video" content="https://www.youtube.com/embed/dQw4w9WgXcQ" /></head></html>'
    throw new Error(`unexpected ${url}`)
  }
  const mails: string[] = []
  const deps = (over: Partial<DeskDeps> = {}, get = router()): Partial<DeskDeps> => ({ get, now: () => NOW, write: { run: (i) => gateway.run(i as never) as never, verify: (i) => gateway.run(i as never) as never }, mailOwner: async (s) => void mails.push(s), ...over })
  beforeEach(async () => { await db.delete(newsRun); await db.delete(post).where(eq(post.kind, 'news')); mails.length = 0 })

  it('picks the story people cover, discuss and search, writes it, links the original with its picture and video, publishes it, and tells the owner why', async () => {
    const r = await runNewsDesk({ deps: deps() })
    expect(r.status).toBe('published')
    const [p] = await db.select().from(post).where(eq(post.kind, 'news'))
    expect(p).toMatchObject({ status: 'published', trending: true, sourceName: 'TechCrunch', sourceUrl: 'https://techcrunch.com/2026/12/09/compute-deal/', coverUrl: 'https://techcrunch.com/wp-content/uploads/deal.jpg', coverCredit: 'Image: TechCrunch', videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', authorName: 'SlidesDone team' })
    expect(p!.summary.length).toBeGreaterThan(150)
    expect(p!.body).toMatch(/## The key points[\s\S]*## Background[\s\S]*## Why it matters[\s\S]*## Words to know/) // a reader gets more than three sentences
    expect(p!.readingMinutes).toBeGreaterThanOrEqual(1)
    expect(p!.title).not.toMatch(/Anthropic and Google sign a huge/) // written fresh, not the publisher's headline
    expect(p!.publishedAt?.toISOString()).toBe(NOW.toISOString())
    const [run] = await db.select().from(newsRun)
    expect(run).toMatchObject({ day: '2026-12-09', status: 'published', postId: p!.id })
    const log = run!.log as { candidates: { title: string; score: number; signals: { outlets: number; hnPoints: number; searchTraffic: number } }[]; chosen: { title: string } }
    expect(log.chosen.title).toMatch(/Anthropic/)
    expect(log.candidates[0]!.signals).toMatchObject({ outlets: 5, hnPoints: 350, searchTraffic: 20000 })
    expect(log.candidates.map((c) => c.title).join('|')).not.toMatch(/deals|Ancient/) // adverts and stale items never reach the shortlist
    expect(mails[0]).toMatch(/^Trending news posted:/)
  })
  it('posts at most one item a day (a second call, another server, a restart: nothing more)', async () => {
    expect((await runNewsDesk({ deps: deps() })).status).toBe('published')
    expect((await runNewsDesk({ deps: deps() })).status).toBe('already')
    expect(await db.select().from(post).where(eq(post.kind, 'news'))).toHaveLength(1)
    const both = await Promise.all([runNewsDesk({ deps: deps() }), runNewsDesk({ deps: deps() })])
    expect(both.map((x) => x.status).sort()).toEqual(['already', 'already'])
  })
  it('the next day it does not post the same story again, and "post another" takes today\'s item down first', async () => {
    await runNewsDesk({ deps: deps() })
    const tomorrow = new Date(NOW.getTime() + 24 * 3_600_000)
    const nextDay = router({}, 24) // a day later the publishers have fresh stories; the one already posted is in the feed again and must be left out
    const next = await runNewsDesk({ deps: deps({ now: () => tomorrow }, nextDay) })
    expect(next.status).toBe('published')
    const rows = await db.select().from(post).where(eq(post.kind, 'news'))
    expect(new Set(rows.map((r) => r.sourceUrl)).size).toBe(2) // two different stories
    const replaced = await runNewsDesk({ replace: true, deps: deps({ now: () => tomorrow }, nextDay) })
    expect(replaced.status).toBe('published')
    const after = await db.select().from(post).where(eq(post.kind, 'news'))
    expect(after.filter((r) => r.status === 'published')).toHaveLength(2) // yesterday's + the new one of today; the first of today is a draft now
    expect(after.filter((r) => r.status === 'draft')).toHaveLength(1)
  })
  it('one source being down is fine; every source down fails the day with the reason (and may be retried later)', async () => {
    const some = await runNewsDesk({ deps: deps({}, router({ tc: new Error('HTTP 503') })) })
    expect(some.status).toBe('published')
    expect((await db.select().from(post).where(eq(post.kind, 'news')))[0]!.sourceName).toBe('The Hindu')
    await db.delete(newsRun); await db.delete(post).where(eq(post.kind, 'news'))
    const none = await runNewsDesk({ deps: deps({}, router({ tc: new Error('HTTP 503'), hindu: new Error('HTTP 503') })) })
    expect(none).toMatchObject({ status: 'failed' })
    expect((await db.select().from(newsRun))[0]).toMatchObject({ status: 'failed' })
    expect(await db.select().from(post).where(eq(post.kind, 'news'))).toHaveLength(0)
    expect((await runNewsDesk({ deps: deps({}, router({ tc: new Error('HTTP 503'), hindu: new Error('HTTP 503') })) })).status).toBe('waiting') // not hammering: a retry only after 30 minutes
    const later = new Date(NOW.getTime() + 31 * 60_000)
    expect((await runNewsDesk({ deps: deps({ now: () => later }) })).status).toBe('published')
  })
  it('only stories from the last 12 hours count; when none qualifies, the window opens once to 24 hours so the day is not left empty', async () => {
    const aged = [{ title: 'Eighteen hour old story about satellites in orbit', slug: 'eighteen', desc: 'A story about satellites that is eighteen hours old and still the freshest of the day.', ago: 18 }, { title: 'Thirty hour old story about batteries', slug: 'thirty', desc: 'A story about batteries that is thirty hours old and too old for even the wide window.', ago: 30 }]
    const r = await runNewsDesk({ deps: deps({}, router({ tc: tcFeed(aged), hindu: hinduFeed([]) })) })
    expect(r.status).toBe('published')
    expect((await db.select().from(post).where(eq(post.kind, 'news')))[0]!.sourceUrl).toMatch(/eighteen/)
    expect(((await db.select().from(newsRun))[0]!.log as { widened: boolean }).widened).toBe(true)
    await db.delete(newsRun); await db.delete(post).where(eq(post.kind, 'news'))
    // with a story inside 12 hours, the older ones are never looked at
    const mixed = [...aged, { title: 'Fresh story about robots learning chores', slug: 'fresh', desc: 'Robots that learn to fold laundry by watching videos of people doing the same chores at home.', ago: 2 }]
    expect((await runNewsDesk({ deps: deps({}, router({ tc: tcFeed(mixed), hindu: hinduFeed([]) })) })).status).toBe('published')
    expect((await db.select().from(post).where(eq(post.kind, 'news')))[0]!.sourceUrl).toMatch(/fresh/)
    expect(((await db.select().from(newsRun))[0]!.log as { widened: boolean }).widened).toBe(false)
    await db.delete(newsRun); await db.delete(post).where(eq(post.kind, 'news'))
    const none = await runNewsDesk({ deps: deps({}, router({ tc: tcFeed([aged[1]!]), hindu: hinduFeed([]) })) })
    expect(none.status).toBe('failed') // 30 hours is too old even for the wide window
  })
  it('a story whose feed gives too little to write from is skipped (nothing is guessed), and an item the checker rejects is never posted', async () => {
    const thin = [{ title: 'Thin story about quantum chips and more', slug: 'thin', desc: 'Short.', ago: 1 }, stories[1]!]
    const r = await runNewsDesk({ deps: deps({}, router({ tc: tcFeed(thin), hindu: hinduFeed([]) })) })
    expect(r.status).toBe('published')
    expect((await db.select().from(post).where(eq(post.kind, 'news')))[0]!.sourceUrl).toMatch(/dog-calendar/)
    await db.delete(newsRun); await db.delete(post).where(eq(post.kind, 'news'))
    const bad = await runNewsDesk({ deps: deps({}, router({ tc: tcFeed([{ title: 'UNSUPPORTED_PLEASE story about quantum chips', slug: 'u', desc: 'Details about quantum chips and the labs behind them.', ago: 1 }]), hindu: hinduFeed([]) })) })
    expect(bad.status).toBe('failed')
    expect(await db.select().from(post).where(eq(post.kind, 'news'))).toHaveLength(0)
  })
  it('a story the AI cannot write cleanly is skipped for the next best; if none can be written, nothing is posted', async () => {
    const hostile = [{ title: 'COPY_PLEASE first story about satellites', slug: 'sat', desc: 'Details about satellites launching into low orbit later this month from a coastal site.', ago: 1 }, ...stories.slice(1, 2)]
    const r = await runNewsDesk({ deps: deps({}, router({ tc: tcFeed(hostile), hindu: hinduFeed([]) })) })
    expect(r.status).toBe('published')
    expect((await db.select().from(post).where(eq(post.kind, 'news')))[0]!.sourceUrl).toMatch(/dog-calendar/)
    await db.delete(newsRun); await db.delete(post).where(eq(post.kind, 'news'))
    const none = await runNewsDesk({ deps: deps({}, router({ tc: tcFeed([{ title: 'FAIL_PLEASE broken story about robots', slug: 'r', desc: 'Robots that learn to fold laundry by watching videos of people doing the same chores at home.', ago: 1 }]), hindu: hinduFeed([]) })) })
    expect(none.status).toBe('failed')
    expect(await db.select().from(post).where(eq(post.kind, 'news'))).toHaveLength(0)
  })
})

describe('the website may show the publishers\' pictures', () => {
  it('every picture host of every source (and the YouTube thumbnail host) is allowed by the website\'s security policy, and only on the website', () => {
    const csp = readFileSync(new URL('../../../../scripts/csp.mjs', import.meta.url), 'utf8')
    for (const h of [...NEWS_SOURCES.flatMap((x) => x.imageHosts), 'i.ytimg.com']) expect(csp, h).toContain(`https://${h}`)
    expect(csp).toMatch(/newsPictures = app === 'web'/)
    expect(csp).toContain('https://www.youtube-nocookie.com') // the on-page video player
    // the Twelve Tools badge in the website footer is a picture from their host: the website's policy lets it load (2026-12-22), the editor's does not
    expect(csp).toMatch(/directoryBadges = app === 'web' \? \['https:\/\/twelve\.tools'\]/)
    expect(readFileSync(new URL('../../../../apps/web/components/layout/Footer.tsx', import.meta.url), 'utf8')).toContain('https://twelve.tools/badge2-dark.svg')
  })
})

describe('nothing public links the reader to the publisher', () => {
  const row = { id: 'x', kind: 'news', slug: 's', title: 't', summary: 'sum', body: 'b', coverUrl: null, coverAlt: null, coverCredit: 'Image: TechCrunch', videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', tags: [], section: null, sortOrder: 0, sourceName: 'TechCrunch', sourceUrl: 'https://techcrunch.com/2026/12/09/a/', trending: true, featured: false, seoTitle: null, seoDescription: null, authorName: 'SlidesDone team', status: 'published', publishedAt: new Date(), readingMinutes: 1, createdAt: new Date(), updatedAt: new Date() } as PostRow
  it('the publisher\'s address is in the owner\'s view only; the public data names the publisher in text', () => {
    expect(JSON.stringify(publicCard(row))).not.toMatch(/techcrunch\.com/)
    expect(JSON.stringify(publicFull(row))).not.toMatch(/techcrunch\.com/)
    expect(publicCard(row)).toMatchObject({ sourceName: 'TechCrunch', coverCredit: 'Image: TechCrunch' })
    expect(adminRow(row).sourceUrl).toBe('https://techcrunch.com/2026/12/09/a/')
  })
})
