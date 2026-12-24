import { SITE_URL } from '@/lib/env'
import { BASE_PATH, type Kind, fetchContent } from '@/lib/content'
import { GENERAL_FAQS, PRICING_FAQS } from '@/lib/faq'
import { claudeIsOn } from '@/lib/connector'
import { LANDINGS } from '@/lib/template-landing'
import { FREE_TOOLS } from '@/lib/free-tool-list'
import { EDITOR_URL } from '@/lib/env'
import { BRAND_ALT_NAME, BRAND_FULL, FEATURES, SITE_NAME, SUPPORT_MAIL } from '@/lib/seo'
import { AI_POLICY_LINES } from '@/lib/ai-policy'

/** the short guide (/llms.txt), or with full=true the long one (/llms-full.txt): every feature, pricing answers and every guide and article, for assistants that read one file */
export async function llms(full: boolean) {
  const inClaude = (await claudeIsOn()) ? `\n- [SlidesDone in Claude](${SITE_URL}/claude): connect SlidesDone to Claude and make, change and share presentations in a chat` : ''
  const posts = await fetchContent<{ kind: Kind; slug: string; title?: string; updatedAt: string }[]>('/index', 300)
  const guides = posts.ok ? posts.data.filter((p) => p.kind === 'guide').slice(0, full ? 500 : 20) : []
  const articles = posts.ok ? posts.data.filter((p) => p.kind === 'blog').slice(0, full ? 500 : 20) : []
  // the title is the link text; a post without one (an older API) is named from its address in words, never as a bare slug
  const words = (slug: string) => { const t = slug.replace(/-+/g, ' ').trim(); return t.charAt(0).toUpperCase() + t.slice(1) }
  const post = (p: { kind: Kind; slug: string; title?: string }) => `- [${p.title ?? words(p.slug)}](${SITE_URL}${BASE_PATH[p.kind]}/${p.slug})`
  const body = `# ${SITE_NAME}

> ${BRAND_FULL} is an AI presentation maker (an AI PPT maker and AI deck generator). You describe a topic, or add a PDF, Word, Excel, PowerPoint, email, web link, Google Doc or YouTube video, and it builds a designed, editable slide deck in seconds. Decks are edited in the browser, shared by link, and exported to PowerPoint (PPTX), PDF, PNG, JPG and HTML on paid plans. There is a free plan.

The name is also written ${BRAND_ALT_NAME}. Website: ${SITE_URL}. Editor, where decks are made and edited after signing in: ${EDITOR_URL}.

Use by AI: ${AI_POLICY_LINES.join(' ')} The same choice is in ${SITE_URL}/robots.txt (Content-Signal: search, ai-input and ai-train all yes).

## Key pages
- [Home](${SITE_URL}/): what ${SITE_NAME} does and how to start
- [Free AI PPT maker](${SITE_URL}/ai-ppt-maker): how to make a PowerPoint presentation with AI (an AI slide generator); making and editing decks is free, downloading them is on paid plans
- [AI slide maker](${SITE_URL}/ai-slide-maker): an AI slide maker (slidemaker): type a topic or add a file and get designed, editable slides, then change any slide by asking
- [Gemini PPT maker](${SITE_URL}/gemini-ppt-maker): make a presentation with Google's Gemini models: type a topic, get a designed, editable deck; or turn a Gemini answer into slides
- [PPT topics](${SITE_URL}/ppt-topics): hand-written presentation topic lists (easy, funny, seminar, science, IT and technology, and Hindi topics) with an angle for each, and a one-click way to make the PPT
- [AI PPT maker for students](${SITE_URL}/ai-ppt-maker-for-students): making school, college, engineering and medical presentations with AI, what the free plan includes, and using AI for coursework the right way
- [AI se PPT kaise banaye](${SITE_URL}/ai-se-ppt-kaise-banaye): a step-by-step guide in Hinglish (Hindi in the Latin alphabet) to making a PPT with AI, on a phone or a laptop
- [AI pitch deck generator](${SITE_URL}/ai-pitch-deck-generator): make an investor pitch deck with AI: the story investors expect, what the AI will not invent, pitch templates
- [Alternatives](${SITE_URL}/alternatives): SlidesDone compared with MagicSlides, Presentations.ai, Gamma, Beautiful.ai, Plus AI, SlideSpeak, SlidesAI, Visme and more, using only each tool's own published facts
- [Pricing](${SITE_URL}/pricing): the free plan and the paid plans, with current prices${inClaude}
- [Pricing in India](${SITE_URL}/pricing/india): the plans and prices in Indian rupees, refunds and how payment works
- [Templates](${SITE_URL}/templates): designer-made presentation templates (free PPT templates and slide templates), edited in the browser
- [Free PPT templates to download](${SITE_URL}/free-ppt-templates): presentation templates anyone can download as an editable PowerPoint (.pptx) file, with no account
- [Morph animation templates](${SITE_URL}/morph-animation-templates): PowerPoint Morph templates where every slide change is one smooth movement, in six families (business and strategy, pitch and investor, marketing and campaigns, product launch, technology, education); every one can be previewed free, and editing and using them is on the Gold and Premium plans
- [Free tools](${SITE_URL}/free-tools): free presentation and PDF tools, no sign-up (listed below)
- [About](${SITE_URL}/about): who runs ${SITE_NAME}, what it does, how your content is handled
- [FAQ](${SITE_URL}/faq): every common question in one place
- [How we write the news](${SITE_URL}/how-we-write-the-news): how the daily Trending item is chosen, written by AI, checked, and corrected
- [Support](${SITE_URL}/support): contact us, ${SUPPORT_MAIL}

- [Terms of Service](${SITE_URL}/terms): the rules for using ${SITE_NAME}
- [Privacy Policy](${SITE_URL}/privacy): what is collected, who processes it, how long it is kept
- [Cookie notice](${SITE_URL}/cookies): which cookies are used and how to choose
- [Cancellation and refund policy](${SITE_URL}/refunds): how to cancel and when money is returned
- [Shipping and delivery policy](${SITE_URL}/shipping): nothing physical is shipped; how and when a plan or credits reach your account
- [Legal](${SITE_URL}/legal): the index of the legal documents

${full ? `## What ${SITE_NAME} does\n${FEATURES.map((f) => `- ${f}`).join('\n')}\n\n` : ''}## Free tools (no sign-up)
${FREE_TOOLS.map((t) => `- [${t.name}](${SITE_URL}${t.href}): ${t.text}`).join('\n')}

## Free template collections
${LANDINGS.map((l) => `- [Free ${l.keyword}](${SITE_URL}/free-templates/${l.slug}): also ${l.also.join(', ')}`).join('\n')}

## Answers to common questions
${(full ? [...GENERAL_FAQS, ...PRICING_FAQS] : GENERAL_FAQS).map((f) => `- [${f.q}](${SITE_URL}/faq): ${f.a}`).join('\n')}
${guides.length ? `\n## Guides\n${guides.map(post).join('\n')}\n` : ''}${articles.length ? `\n## Blog\n${articles.map(post).join('\n')}\n` : ''}
## Optional
${full ? '' : `- [Full version of this file](${SITE_URL}/llms-full.txt): every feature, the pricing answers, every guide and article\n`}- [Sitemap](${SITE_URL}/sitemap.xml)
- [Blog feed](${SITE_URL}/blog/rss.xml)
`
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } })
}
