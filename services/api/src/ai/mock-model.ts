import { crc32, deflateSync } from 'node:zlib'
import { ProviderError, type TextRequest } from '@prompttoppt/ai'
import { DESIGNS } from '@prompttoppt/theme'
import { mockUnderstand, mockWrite } from './mock-assistant.ts'

/**
 * Deterministic stand-in for a model (AI_PROVIDER=mock). Understands the [task:*] marker and the
 * <params> JSON from prompts.ts, and returns schema-valid output. Used by tests and for key-less dev.
 */
const params = (p: string): Record<string, any> => {
  const m = p.match(/<params>([\s\S]*?)<\/params>/)
  return m ? JSON.parse(m[1]!) : {}
}
const words = (s: string) => (s.match(/<user_request>\n([\s\S]*?)\n<\/user_request>/)?.[1] ?? '').trim()

/**
 * The mock model, as the provider calls it. Test hook "slow_please" in an assistant message: its understanding call waits until the request is stopped (its abort
 * signal) or 20 s pass, so the Stop and the deadline can be tested in the middle of a request (pass C).
 */
export function mockRespondAsync(req: TextRequest): string | Promise<string> {
  if (/\[task:assist_understand\]/.test(req.system) && /<message>\n[^<]*slow_please/.test(req.prompt)) {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => resolve(mockRespond(req)), 20_000)
      const stop = () => { clearTimeout(t); reject(Object.assign(new Error('aborted'), { name: 'AbortError' })) }
      if (req.signal?.aborted) stop(); else req.signal?.addEventListener('abort', stop, { once: true })
    })
  }
  return mockRespond(req)
}

const videoIdOf = (req: Pick<TextRequest, 'videoLink'>) => req.videoLink?.url.split('v=')[1] ?? ''
/** how long the mock's video is (seconds), read from its id: "long…" 2 hours, "medium…" 50 minutes, any other 10 minutes */
export const mockVideoSeconds = (req: Pick<TextRequest, 'videoLink'>): number => {
  const id = videoIdOf(req)
  return id.startsWith('long') ? 7200 : id.startsWith('medium') ? 3000 : 600
}

export function mockRespond(req: TextRequest): string {
  const task = req.system.match(/\[task:(\w+)\]/)?.[1]
  const p = params(req.prompt)

  if (task === 'analyze') {
    const text = words(req.prompt)
    const n = text.split(/\s+/).filter(Boolean).length
    const count = text.match(/(\d{1,3})\s*slides?/i)?.[1]
    return JSON.stringify({
      topic: text.slice(0, 120) || 'Untitled', language: 'en',
      ...(count ? { slideCount: Number(count) } : {}),
      requiredSections: [], specificity: n > 12 ? 'detailed' : 'broad_topic', missing: n > 12 ? [] : ['audience', 'objective'],
    })
  }
  if (task === 'sitetranslate') {
    const strings: string[] = JSON.parse(req.prompt.match(/<strings>([\s\S]*?)<\/strings>/)?.[1] ?? '[]')
    return JSON.stringify({ t: strings.map((s) => `[${p['language']}] ${s}`) })
  }
  // the Edit with AI check step (assistant/check.ts): the answer matches, unless the message asks the mock to disagree
  if (task === 'assist_check') return JSON.stringify(/<message>\n[^<]*mock_mismatch/.test(req.prompt) ? { verdict: 'mismatch', problems: [{ kind: 'wrong', part: 'mock_mismatch', why: 'the mock was asked to disagree.' }] } : { verdict: 'matches', problems: [] })
  if (task === 'news_verify') {
    if (req.prompt.includes('FAIL_VERIFY')) throw new Error('mock model failure')
    return JSON.stringify({ unsupported: req.prompt.includes('UNSUPPORTED_PLEASE') ? ['it claims something the story does not say'] : [] })
  }
  if (task === 'news_write') {
    const story = JSON.parse(req.prompt.match(/<story>\n([\s\S]*?)\n<\/story>/)?.[1] ?? '{}') as { publisher?: string; originalHeadline?: string }
    if ((story.originalHeadline ?? '').includes('FAIL_PLEASE')) throw new Error('mock model failure')
    if ((story.originalHeadline ?? '').includes('COPY_PLEASE')) return JSON.stringify({ headline: story.originalHeadline, summary: `${story.originalHeadline} ${story.originalHeadline}`.padEnd(200, ' x'), why: '', tags: ['tech'] })
    const kw = (story.originalHeadline ?? '').toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3).slice(0, 8)
    const topic = kw.slice(0, 3).join(' and ') || 'technology'
    return JSON.stringify({
      // (a real headline is 45-62 characters, the same rule the writer's prompt gives)
      headline: `Latest in ${kw.slice(0, 2).join(' and ') || topic} draws attention`,
      summary: `${story.publisher ?? 'A publisher'} reports a development involving ${kw.slice(0, 4).join(', ') || 'technology'}. The report is short and gives few details, so readers who want the full story, the context and the numbers can follow the publisher's coverage.`,
      keyPoints: [`The report concerns ${kw.slice(0, 2).join(' and ') || 'technology'}.`, `${story.publisher ?? 'The publisher'} describes the development briefly.`, 'Few further details are given in the report itself.'],
      background: [
        'Technology news often moves quickly, and a single report rarely tells the whole story. Readers usually get the clearest picture by following a development over several days as more details are confirmed and explained by the people involved.',
        'Reports of this kind usually begin with a short announcement and a few headline facts, and the details that explain how something works or why it was built a certain way come later, often from the engineers and designers who made the decision.',
        'When a company or a research team announces something new, the first reports focus on what is claimed. Independent testing, expert reaction and real world use then show how much of it holds up, which is why early coverage is best read with some patience.',
      ],
      terms: [{ term: 'Early coverage', meaning: 'The first reports on a development, written before most details have been checked or explained by others.' }],
      why: 'A useful background item for anyone who follows this topic.',
      tags: ['tech', 'news'],
    })
  }
  if (task === 'free_outline') {
    const n: number = p['slides'] ?? 8
    return JSON.stringify({ title: words(req.prompt).slice(0, 100) || 'Untitled', slides: Array.from({ length: n }, (_, i) => ({ title: `Point ${i + 1}`, points: ['First idea', 'Second idea', 'Third idea'] })) })
  }
  if (task === 'youtube_notes') {
    // the video id picks the case: "private…" Google cannot open it, "nowatch…" the model says it could not watch it, "long…" / "medium…" set its length (mockVideoSeconds)
    const id = videoIdOf(req)
    if (id.startsWith('private')) throw new ProviderError('video link not readable (HTTP 403): this video is private', 'input_unreadable', false)
    if (id.startsWith('nowatch')) return JSON.stringify({ watchable: false, title: '', language: '', durationSec: null, points: [] })
    const seen = Math.min(mockVideoSeconds(req), req.videoLink?.endSec ?? Infinity)
    return JSON.stringify({
      watchable: true, title: 'How neural networks learn', language: 'en', durationSec: seen,
      points: Array.from({ length: 8 }, (_, i) => ({ heading: `Key idea ${i + 1}`, summary: `What the video explains in part ${i + 1}, in one or two sentences.`, start: `${Math.floor((i * seen) / 8 / 60)}:${String(Math.floor((i * seen) / 8) % 60).padStart(2, '0')}` })),
    })
  }
  if (task === 'free_script') {
    const n: number = p['slides'] ?? 6
    const body = req.prompt.match(/<user_request>\n([\s\S]*?)\n<\/user_request>/)?.[1] ?? ''
    if (body.includes('FAIL_PLEASE')) throw new Error('mock model failure')
    return JSON.stringify({ title: body.split(/\s+/).slice(0, 6).join(' ') || 'Script', slides: Array.from({ length: n }, (_, i) => ({ title: `Beat ${i + 1}`, points: ['First idea from the script', 'Second idea', 'Third idea'] })) })
  }
  if (task === 'free_notes') {
    const n: number = p['slides'] ?? 5
    const body = req.prompt.match(/<user_request>\n([\s\S]*?)\n<\/user_request>/)?.[1] ?? ''
    if (body.includes('FAIL_PLEASE')) throw new Error('mock model failure')
    return JSON.stringify({ title: body.split(/\s+/).slice(0, 5).join(' ') || 'Notes', slides: Array.from({ length: n }, (_, i) => ({ title: `Topic ${i + 1}`, points: ['First idea from the notes', 'Second idea'] })) })
  }
  // the text AI free tools (free-tools/speaker-notes.ts, topic-ideas.ts, ppt-summary.ts): a slide list in <slide n="…"> tags; FAIL_PLEASE in the data = a failing model,
  // SKIP_A_SLIDE = an answer that leaves a slide out (the gateway re-asks; both answers are wrong, so the run fails)
  if (task === 'free_speaker_notes' || task === 'free_summary') {
    if (req.prompt.includes('FAIL_PLEASE')) throw new Error('mock model failure')
    const nums = [...req.prompt.matchAll(/<slide n="(\d+)">\n([\s\S]*?)\n<\/slide>/g)].map((m) => ({ n: Number(m[1]), text: m[2]!.split('\n')[0]!.slice(0, 80) }))
    const kept = req.prompt.includes('SKIP_A_SLIDE') ? nums.slice(1) : nums
    if (task === 'free_speaker_notes') return JSON.stringify({ notes: kept.map((s) => ({ slide: s.n, text: `Here is what I want you to take from ${s.text}: it matters because it moves our story forward, and next we build on it.` })) })
    return JSON.stringify({ title: nums[0]?.text || 'Presentation', summary: 'A mock one-paragraph summary of the presentation and its conclusion.', keyPoints: ['First key point.', 'Second key point.', 'Third key point.', 'Fourth key point.'], slides: kept.map((s) => ({ slide: s.n, line: `Says ${s.text}` })) })
  }
  if (task === 'free_topics') {
    const subject = words(req.prompt)
    if (subject.includes('FAIL_PLEASE')) throw new Error('mock model failure')
    const avoid = new Set((req.prompt.match(/<avoid>\n([\s\S]*?)\n<\/avoid>/)?.[1] ?? '').split('\n').filter(Boolean))
    const types = ['informative', 'persuasive', 'case-study', 'how-to', 'debate', 'research', 'comparison', 'story']
    // asked again with the shown titles in <avoid>: the next 20 numbers, so the answer is new
    const start = avoid.size
    return JSON.stringify({ ideas: Array.from({ length: 20 }, (_, i) => ({ title: `${subject.slice(0, 60)} idea ${start + i + 1}`, angle: `Why idea ${start + i + 1} about ${subject.slice(0, 40)} matters to this audience.`, type: types[i % types.length] })) })
  }
  if (task === 'free_pdf') {
    return JSON.stringify({ title: 'Mock document', summary: 'A short mock summary.', keyPoints: ['One', 'Two', 'Three', 'Four'], slides: Array.from({ length: 6 }, (_, i) => ({ title: `Part ${i + 1}`, points: ['Alpha', 'Beta', 'Gamma'] })) })
  }
  if ((task === 'askdeck' || task === 'webresearch' || task === 'imageread' || task === 'mediaread' || task === 'framesread') && req.prompt.includes('FAIL_PLEASE')) throw new Error('mock model failure') // lets tests exercise the refund path
  if (task === 'askdeck') {
    const deck = req.prompt.match(/<deck>\n([\s\S]*?)\n<\/deck>/)?.[1] ?? ''
    const q = req.prompt.match(/<question>([\s\S]*?)<\/question>/)?.[1] ?? ''
    if (/^(make|add|delete|change)\b/i.test(q.trim())) return JSON.stringify({ answer: 'That is a change.', slides: [], isEdit: true }) // (the mock reads a change request the way the real model is told to)
    const focus = req.prompt.match(/<focus>([\s\S]*?)<\/focus>/)?.[1] ?? ''
    // the mock answers FROM the context it was given, so a test can see that the slide on screen, the selection and the picture really reached the model
    if (focus) return JSON.stringify({ answer: `Looking at ${focus.slice(0, 600)}${req.images?.length ? ` and the picture I was shown (${req.images.length})` : ''}`, slides: [1] })
    return JSON.stringify(/not in the deck|unknowable/i.test(q) ? { answer: 'The deck does not say.', slides: [] } : { answer: `From the deck: ${deck.split('\n')[0]?.slice(0, 200) ?? ''}`, slides: [1] })
  }
  if (task === 'imageread') {
    if (req.images?.length && Buffer.from(typeof req.images[0]!.data === 'string' ? req.images[0]!.data : req.images[0]!.data).includes('BLANK_PICTURE')) return JSON.stringify({ title: '', kind: 'photo', legible: false, text: '' })
    // a chart photographed by the page reader (sources/render.ts): the mock reads it as a chart with printed values
    if (req.images?.length && /"filename":"chart \d+ of /.test(req.prompt)) return JSON.stringify({ title: 'Market share', kind: 'chart', legible: true, text: 'Bar chart: Market share (%)\nBrand | Share (%)\nAlpha | 42\nBeta | 35\nGamma | 23' })
    if (req.images?.length && Buffer.from(typeof req.images[0]!.data === 'string' ? req.images[0]!.data : req.images[0]!.data).includes('CHART_PICTURE')) return JSON.stringify({ title: 'Revenue chart', kind: 'chart', legible: true, text: 'Bar chart: Revenue by year (INR crore)\nYear | Revenue\n2023 | 120.5\n2024 | 150\n2025 | 171.25' })
    return JSON.stringify({ title: 'Mock picture', kind: 'notes', legible: true, text: 'Zorvex Bikes sold 4,200 electric bicycles in 2025.\nFactory: Pune.\nNext step: second factory in Chennai in 2027.' })
  }
  if (task === 'mediaread') {
    const data = req.media?.[0]?.data
    const buf = typeof data === 'string' ? Buffer.from(data, 'base64') : data ? Buffer.from(data) : Buffer.alloc(0)
    if (buf.includes('SILENT_MEDIA') || req.prompt.includes('SILENT_FILE')) return JSON.stringify({ title: '', language: '', hasSpeech: false, text: '' })
    return JSON.stringify({ title: 'Mock recording', language: 'en', hasSpeech: true, text: '0:00 Zorvex Bikes sold 4,200 electric bicycles in 2025.\n0:25 The factory in Pune employs 310 people.\n2:10 Next step is a second factory in Chennai in 2027.' })
  }
  if (task === 'framesread') {
    const frames = (p['frames'] as { index: number }[] | undefined) ?? []
    return JSON.stringify({ frames: frames.map((f) => ({ index: f.index, text: f.index === 1 ? 'Quarterly results: revenue 86 crore rupees' : '' })) })
  }
  if (task === 'webresearch') return 'Mock web brief: the topic is widely covered; key facts follow. [example.com]'
  if (task === 'critic') return JSON.stringify({ defects: [] })
  if (task === 'design_pick') { const m = /<templates>\n([^\n|]+) \|/.exec(req.prompt); return JSON.stringify({ designId: m?.[1]?.trim() ?? '', reason: 'mock' }) }
  if (task === 'morph_match') { const m = /<templates>\n([^\n|]+) \|/.exec(req.prompt); return JSON.stringify({ choice: m?.[1]?.trim() ?? 'none', confidence: 0.8, reason: 'mock' }) }
  if (task === 'picture_query') return JSON.stringify({ queries: [String(p['topic'] ?? p['intent'] ?? 'business meeting').slice(0, 60)] })
  if (task === 'picture_verify') return JSON.stringify({ score: 4, reason: 'mock' })
  if (task === 'directions') {
    return JSON.stringify({
      directions: ['Executive overview', 'How it works', 'Business use cases', 'Adoption roadmap'].map((t, i) => ({
        id: t.toLowerCase().replace(/\W+/g, '-'), title: t, description: `${t} of ${p['topic']}`, suggestedSlideCount: [6, 8, 8, 7][i],
      })),
    })
  }
  if (task === 'file_template_fill') {
    type Sl = { id: string; maxChars: number; detail: boolean; numeric?: boolean; role: string }
    type Ts = { index: number; kind: string; slots: Sl[]; charts?: { id: string; categories: number; series: number }[] }
    const topic = String(p['topic'] ?? 'Deck')
    const tss = (p['templateSlides'] ?? []) as Ts[]
    const n: number = p['slideCount'] ?? 6
    const shorten = p['shorten'] as { scene: string; id: string; maxChars: number }[] | undefined
    if (shorten) {
      const by = new Map<string, Record<string, string>>()
      for (const x of shorten) by.set(x.scene, { ...(by.get(x.scene) ?? {}), [x.id]: topic.slice(0, Math.max(4, x.maxChars - 2)) })
      return JSON.stringify({ title: topic.slice(0, 60), slides: Array.from({ length: n }, (_, i) => ({ use: 0, fields: by.get(`s${i}`) ?? {} })) })
    }
    const cover = tss.find((t) => t.kind === 'cover') ?? tss[0]
    const content = tss.filter((t) => t.kind === 'content')
    const closing = tss.find((t) => t.kind === 'closing')
    const chrome = (p['chrome'] ?? []) as { id: string; maxChars: number }[]
    return JSON.stringify({
      title: topic.slice(0, 60),
      chrome: Object.fromEntries(chrome.map((c, k) => [c.id, k === 0 ? topic.slice(0, Math.max(4, Math.min(c.maxChars, 14))) : ''])),
      slides: Array.from({ length: n }, (_, i) => {
        const t = (i === 0 ? cover : i === n - 1 && closing ? closing : content[(i - 1) % Math.max(1, content.length)] ?? cover)!
        // a chart gets the figures the request itself contains (the first ones, in order), as the real model is told to do
        const nums = (words(req.prompt).match(/\d[\d.]*/g) ?? []).map(Number).filter((v) => Number.isFinite(v))
        const charts = p['figuresAllowed'] && nums.length >= 2 ? Object.fromEntries((t.charts ?? []).map((c) => [c.id, { labels: nums.slice(0, 4).map((_, q) => `Point ${q + 1}`), series: [{ name: 'Figures', values: nums.slice(0, 4) }] }])) : undefined
        return { use: t.index, notes: `Say something specific about point ${i + 1}.`, ...(charts && Object.keys(charts).length ? { charts } : {}), fields: Object.fromEntries(t.slots.map((s) => [s.id, s.detail || s.numeric ? '' : `${topic} point ${i + 1} ${s.role}`.slice(0, Math.max(4, Math.min(s.maxChars - 2, 60)))])) }
      }),
    })
  }
  if (task === 'template_fill') {
    type Sl = { id: string; maxChars: number; detail: boolean; ticker?: boolean; numeric?: boolean }
    const shorten = p['shorten'] as { scene: string; id: string; maxChars: number }[] | undefined
    const topic = String(p['topic'] ?? 'Deck')
    if (shorten) {
      const by = new Map<string, Record<string, string>>()
      for (const x of shorten) by.set(x.scene, { ...(by.get(x.scene) ?? {}), [x.id]: topic.slice(0, Math.max(4, x.maxChars - 2)) })
      return JSON.stringify({ title: topic.slice(0, 60), scenes: [...by].map(([scene, fields]) => ({ scene, fields })) })
    }
    const scenes = (p['scenes'] ?? []) as { scene: string; title: string; slots: Sl[] }[]
    const chrome = (p['chrome'] ?? []) as { id: string; maxChars: number }[]
    return JSON.stringify({
      title: topic.slice(0, 60),
      chrome: Object.fromEntries(chrome.map((c, k) => [c.id, k === 0 ? topic.slice(0, Math.max(4, Math.min(c.maxChars, 14))) : ''])),
      scenes: scenes.map((sc) => ({ scene: sc.scene, notes: `Say something specific about ${sc.title}.`, fields: Object.fromEntries(sc.slots.map((s) => [s.id, s.detail || s.numeric ? '' : `${topic} ${sc.title}`.slice(0, Math.max(4, Math.min(s.maxChars - 2, 60)))])) })),
    })
  }
  if (task === 'morph_plan') {
    const n: number = p['slideCount'] ?? 8
    const mid = ['cards-row', 'spotlight', 'cards-column', 'timeline', 'compare', 'cards-grid']
    return JSON.stringify({
      title: String(p['topic'] ?? 'Deck').slice(0, 100),
      concepts: ['Alpha', 'Beta', 'Gamma', 'Delta'].map((h) => ({ heading: `Idea ${h}`, text: `What ${h} means for the audience.` })),
      scenes: Array.from({ length: n }, (_, i) => ({
        scene: i === 0 ? 'cover' : i === n - 1 ? 'closing' : mid[(i - 1) % mid.length], title: i === 0 ? String(p['topic']).slice(0, 80) : `Point ${i} of the story`,
        subtitle: `Slide ${i + 1} in a sentence.`, ...(i > 0 && i < n - 1 && mid[(i - 1) % mid.length] === 'spotlight' ? { focus: i % 4 } : {}), notes: `Say something specific about slide ${i + 1}.`,
      })),
      imageIntent: 'A team working together at a table', imageQuery: 'team working together',
    })
  }
  if (task === 'deck_parts') {
    const k: number = p['parts'] ?? 2
    return JSON.stringify({ title: String(p['topic'] ?? 'Deck').slice(0, 100), parts: Array.from({ length: k }, (_, i) => ({ heading: `Part ${i + 1} of the story`, covers: [`What part ${i + 1} covers`] })) })
  }
  if (task === 'outline') {
    const n: number = p['slideCount'] ?? 8
    const mid = ['title-body', 'process', 'comparison', 'split-image-text', 'timeline', 'table']
    // one part of a long deck (params.part): only the first part opens with the title slide and only the last one closes, as the real model is told
    const part = p['part'] as { number: number; of: number } | undefined
    const opens = !part || part.number === 1
    const closes = !part || part.number === part.of
    return JSON.stringify({
      title: String(p['topic'] ?? 'Deck').slice(0, 100),
      slides: Array.from({ length: n }, (_, i) => ({
        title: i === 0 && opens ? String(p['topic']).slice(0, 80) : i === n - 1 && closes ? 'Thank you' : part ? `Part ${part.number}, key point ${i + 1}` : `Key point ${i}`,
        purpose: `Slide ${i + 1} purpose`,
        layout: i === 0 && opens ? 'title' : i === n - 1 && closes ? 'thank-you' : mid[(i - 1 + mid.length) % mid.length],
        keyPoints: ['Point A', 'Point B'], needsVisual: false,
      })),
    })
  }
  if (task === 'slides') {
    const outline: { title: string; layout: string }[] = p['outline'] ?? []
    return JSON.stringify({
      slides: outline.map((o) => {
        const base = { layout: o.layout, title: o.title, speakerNotes: 'Mock speaker notes.' }
        switch (o.layout) {
          case 'title': case 'section-divider': case 'thank-you': return { ...base, subtitle: 'Mock subtitle' }
          case 'split-image-text': return { ...base, bullets: ['First point', 'Second point', 'Third point'], imagePrompt: 'A team collaborating around a table', imageAlt: 'Team collaborating' }
          case 'process': case 'timeline': return { ...base, steps: [1, 2, 3].map((k) => ({ label: `Step ${k}`, detail: `Detail for step ${k}` })) }
          case 'comparison': return { ...base, left: { heading: 'Before', bullets: ['Manual', 'Slow'] }, right: { heading: 'After', bullets: ['Automated', 'Fast'] } }
          case 'table': return { ...base, header: ['Option', 'Strength'], rows: [['A', 'Simple'], ['B', 'Flexible']] }
          case 'agenda': return { ...base, items: [1, 2, 3].map((k) => ({ label: `Topic ${k}`, detail: 'Mock detail' })) }
          case 'team': return { ...base, people: [1, 2].map((k) => ({ name: `Person ${k}`, role: 'Role', bio: 'Mock bio' })) }
          case 'matrix': return { ...base, quadrants: [1, 2, 3, 4].map((k) => ({ heading: `Quadrant ${k}`, bullets: ['Mock point'] })) }
          case 'big-number': return { ...base, value: '42', label: 'Mock label', context: ['Mock context'] }
          case 'roadmap': return { ...base, phases: [1, 2, 3].map((k) => ({ label: `Phase ${k}`, heading: `Milestone ${k}`, bullets: ['Mock'] })) }
          case 'architecture': return { ...base, layers: [1, 2].map((k) => ({ name: `Layer ${k}`, items: ['A', 'B'] })) }
          case 'case-study': return { ...base, client: 'Mock client', challenge: 'Mock challenge', approach: ['Mock approach'], results: ['Mock result'], headline: { value: '10x', label: 'Mock' } }
          case 'quote': return { layout: 'quote', quote: 'Mock quote', attribution: 'Mock' }
          case 'metrics': return { ...base, metrics: [{ value: '1', label: 'One' }, { value: '2', label: 'Two' }] }
          case 'chart': return { ...base, chartType: 'bar', labels: ['A', 'B'], series: [{ name: 'S', values: [1, 2] }], takeaway: 'Mock takeaway' }
          case 'funnel': return { ...base, stages: [1, 2, 3].map((k) => ({ label: `Stage ${k}`, detail: 'Mock detail' })) }
          case 'swot': return { ...base, strengths: ['Mock strength'], weaknesses: ['Mock weakness'], opportunities: ['Mock opportunity'], threats: ['Mock threat'] }
          case 'pricing': return { ...base, tiers: [{ name: 'Basic', price: '$10', features: ['Mock feature'] }, { name: 'Plus', price: '$20', features: ['Mock feature'], featured: true }] }
          case 'pillars': return { ...base, pillars: [1, 2, 3].map((k) => ({ heading: `Pillar ${k}`, detail: 'Mock detail' })) }
          case 'quiz': return { ...base, question: 'Mock question?', options: ['Option A', 'Option B', 'Option C'], answer: 1, explanation: 'Mock explanation' }
          default: return { ...base, layout: 'title-body', bullets: ['Point one', 'Point two', 'Point three'] }
        }
      }),
    })
  }
  if (task === 'aiedit') {
    if (req.prompt.includes('FAIL_PLEASE')) throw new Error('mock model failure') // lets tests exercise the refund path
    const slide = JSON.parse(req.prompt.match(/<slide>\n([\s\S]*?)\n<\/slide>/)![1]!)
    const tag = (s: unknown) => (typeof s === 'string' ? `${s} ✎` : s)
    return JSON.stringify({ slide: { ...slide, ...(slide.title ? { title: tag(slide.title) } : {}), ...(slide.bullets ? { bullets: slide.bullets.map(tag) } : {}) } })
  }
  if (task === 'subjectbox') return JSON.stringify(/unicorn/i.test(req.prompt) ? { found: false } : { found: true, box_2d: [200, 550, 650, 850] }) // (a subject on the right of the picture; "unicorn" is never there)
  // the layout of a slide picture (assistant/design-vision.ts): a two-column content slide with a band on top, the title, two lists and a footer line (layout only, no words, no colours)
  if (task === 'assist_design') return JSON.stringify({ background: { kind: 'color' }, regions: [
    { role: 'shape', box_2d: [0, 0, 30, 1000], shape: 'rect' },
    { role: 'title', box_2d: [80, 60, 220, 940], align: 'left', size: 'l' },
    { role: 'bullets', box_2d: [280, 60, 860, 480], align: 'left', size: 's' },
    { role: 'bullets', box_2d: [280, 520, 860, 940], align: 'left', size: 's' },
    { role: 'caption', box_2d: [900, 60, 950, 940], align: 'left', size: 'xs' },
  ] })
  // the reading step restates the message as it is (the deterministic understanding below reads the message itself)
  if (task === 'assist_read') { const m = req.prompt.match(/<message>\n([\s\S]*?)\n<\/message>/)?.[1]?.trim() || 'the message'; // memory (docs/ASSISTANT_MEMORY.md): "remember that …" proposes that note ("… in all my decks" = for all decks); "forget everything" takes back every <memory> note
    const note = /remember that ([^.;]+)/i.exec(m)?.[1]?.trim(), ids = /forget everything/i.test(m) ? [...req.prompt.matchAll(/^- \[([^\]]+)\]/gm)].map((x) => x[1]) : []
    return JSON.stringify({ request: m, relation: 'new', assumptions: [], parts: m.split(/\s*;\s*|\s*,\s*and\s+|\.\s+(?=[A-Za-z])/).map((x) => x.trim()).filter(Boolean).slice(0, 12), remember: note ? [{ text: note.replace(/\s+in all my decks$/i, ''), kind: 'about', scope: /all my decks/i.test(note) ? 'all' : 'deck' }] : [], forget: ids }) }
  // replies in the person's language (assistant/reply-language.ts): each line marked with the language, numbers kept (a line ending in "DROP_NUMBERS" loses its digits, to test the check)
  if (task === 'assist_translate') { const lang = /into ([^,]+), for the person/.exec(req.system)?.[1] ?? 'X'; const lines = JSON.parse(req.prompt.match(/<lines>([\s\S]*)<\/lines>/)?.[1] ?? '[]') as string[]; return JSON.stringify({ t: lines.map((l) => (l.endsWith('DROP_NUMBERS') ? `[${lang}] ${l.replace(/\d/g, '')}` : `[${lang}] ${l}`)) }) }
  if (task === 'assist_understand') return mockUnderstand(req.prompt)
  if (task === 'assist_write') return mockWrite(req.system, req.prompt)
  if (task === 'aiassist') {
    const ins = (req.prompt.match(/<instruction>\n([\s\S]*?)\n<\/instruction>/)?.[1] ?? '').toLowerCase()
    if (ins.includes('fail_please')) throw new Error('mock model failure')
    const ops: unknown[] = []
    const unsupported: string[] = []
    if (ins.includes('animate')) ops.push({ op: 'set_motion', preset: 'zoom' })
    if (ins.includes('colo')) ops.push({ op: 'set_colors', primary: '#B4232C', accent: '#F59E0B', mode: 'light' })
    if (ins.includes('premium template')) ops.push({ op: 'set_template', id: DESIGNS.find((d) => d.premium)!.id })
    if (ins.includes('update the content') && req.prompt.includes('<source id="link1"')) {
      const id = req.prompt.match(/"id":"([^"]+)","n":2,/)?.[1]
      const slide = id ? JSON.parse(req.prompt.match(new RegExp(`\\{"id":"${id}"[^\\n]*"content":(\\{.*\\})\\}$`, 'm'))![1]!) : null
      const fact = req.prompt.match(/<source id="link1"[^>]*>\n([\s\S]*?)\n<\/source>/)?.[1]?.slice(0, 40) ?? ''
      if (slide) ops.push({ op: 'edit_slide', slideId: id, content: { ...slide, title: `From link: ${fact}`.slice(0, 80) } })
    }
    if (ins.includes('shorten')) {
      const id = req.prompt.match(/"id":"([^"]+)","n":2,/)?.[1]
      const slide = id ? JSON.parse(req.prompt.match(new RegExp(`\\{"id":"${id}"[^\\n]*"content":(\\{.*\\})\\}$`, 'm'))![1]!) : null
      if (slide) ops.push({ op: 'edit_slide', slideId: id, content: { ...slide, ...(slide.title ? { title: `${slide.title} ✎` } : {}) } })
    }
    if (ins.includes('more bullet points')) {
      // a model that only REWORDS the points the first time, and adds them when told its first answer did not ("stubborn" never does)
      const id = req.prompt.match(/"id":"([^"]+)","n":2,/)?.[1]
      const slide = id ? JSON.parse(req.prompt.match(new RegExp(`\\{"id":"${id}"[^\\n]*"content":(\\{.*\\})\\}$`, 'm'))![1]!) : null
      const n = Number(ins.match(/(\d+) more bullet points/)?.[1] ?? 2)
      if (slide?.bullets) {
        const retry = ins.includes('did not add the points') && !ins.includes('stubborn')
        ops.push({ op: 'edit_slide', slideId: id, content: { ...slide, bullets: retry ? [...slide.bullets, ...Array.from({ length: n }, (_, i) => `Added point ${i + 1}`)] : slide.bullets.map((b: string) => `${b}.`) } })
      }
    }
    if (/photo|image|picture/.test(ins)) {
      const first = req.prompt.match(/"id":"([^"]+)","n":1,"layout":"([^"]+)"/)
      if (first) ops.push({ op: 'add_image', slideId: first[1], placement: ['title', 'section-divider', 'thank-you', 'quote', 'big-number'].includes(first[2]!) ? 'background' : 'beside', prompt: 'A modern red electric hatchback on a coastal road at sunset' })
    }
    if (ins.includes('export')) unsupported.push('I cannot export.')
    return JSON.stringify({ reply: ops.length ? 'Done — I updated the deck.' : 'I could not do that.', operations: ops, unsupported })
  }
  throw new Error(`mock: unknown task ${task}`)
}

/** Deterministic 192×108 gradient PNG for AI_PROVIDER=mock (colours derived from the prompt). `BLOCK_PLEASE` / `FAIL_PLEASE` exercise error paths. */
export function mockImage(req: { prompt: string }): { bytes: Uint8Array; mime: string } {
  if (req.prompt.includes('BLOCK_PLEASE')) throw new ProviderError('blocked: IMAGE_SAFETY', 'blocked', false)
  if (req.prompt.includes('FAIL_PLEASE')) throw new ProviderError('mock image failure', 'mock_failure', false)
  let h = 0
  for (const ch of req.prompt) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const [r1, g1, b1] = [h & 255, (h >> 8) & 255, (h >> 16) & 255]
  const [W, H] = [192, 108]
  const raw = Buffer.alloc((W * 3 + 1) * H)
  for (let y = 0; y < H; y++) {
    raw[y * (W * 3 + 1)] = 0
    for (let x = 0; x < W; x++) {
      const t = (x + y) / (W + H)
      const o = y * (W * 3 + 1) + 1 + x * 3
      raw[o] = Math.round(r1 * (1 - t) + 255 * t * 0.4)
      raw[o + 1] = Math.round(g1 * (1 - t) + 200 * t * 0.5)
      raw[o + 2] = Math.round(b1 * (1 - t) + 160 * t * 0.6)
    }
  }
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4)
    len.writeUInt32BE(data.length)
    const body = Buffer.concat([Buffer.from(type), data])
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(crc32(body))
    return Buffer.concat([len, body, crc])
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(W, 0)
  ihdr.writeUInt32BE(H, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 2 // RGB
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
  return { bytes: new Uint8Array(png), mime: 'image/png' }
}
