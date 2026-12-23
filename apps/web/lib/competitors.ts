/**
 * The tools we are compared with, for /alternatives (SEO audit 2026-12-10, action plan #14).
 *
 * THE RULE: a fact is here only if it was read on the vendor's OWN site (pricing, product, help or terms pages) on CHECKED_ON, and each fact names the page(s) it came from.
 * Not used: reviews, blogs, search-result summaries, and anything a vendor's own pages contradict (those cells are left out, and the page says "not stated"). Gamma's pricing page
 * refused our reader, so no Gamma price is published (only what its help centre states). Prices change: re-check every fact and move CHECKED_ON before editing a number.
 * Suite 145 #14 checks that every fact has a source on the vendor's own domain.
 */
export const CHECKED_ON = '2026-12-10'
export const CHECKED_ON_LABEL = '10 December 2026'

/** the rows of every comparison, in order; `ours` is built from our own plan data and code in lib/compare.ts */
export const ROWS = [
  ['kind', 'What it is'],
  ['free', 'Free plan'],
  ['paid', 'Paid plans'],
  ['inputs', 'What it builds a deck from'],
  ['export', 'Export'],
  ['edit', 'Editing and AI edits'],
  ['languages', 'Languages'],
] as const
export type RowKey = (typeof ROWS)[number][0]

/** one statement about the vendor's product and the official page(s) it was read on */
export interface Fact { text: string; src: string[] }

export interface Competitor {
  slug: string
  name: string
  /** the page title when it is not the default "{name} Alternative: SlidesDone Compared" (at most 47 characters; the site adds " | SlidesDone"). Our free plan is
   *  what makes "free" true here: it makes and edits decks; downloading is on paid plans, as the comparison table says. */
  title?: string
  /** other names people search for it by (for example "Decktopus AI"); shown in one FAQ answer */
  alsoCalled?: string[]
  /** the currency its price row is shown in, when it is not US dollars (the note under the table says so) */
  priceCurrency?: 'rupees'
  /** its own domain: every source of its facts must be on it */
  host: string
  /** the day THIS tool's facts were read, when it is not CHECKED_ON_LABEL (MagicSlides and Canva were re-read on 17 December 2026) */
  checkedOn?: string
  /** only these rows are compared, when the tool's own pages could not be read for the others (Canva refused automated reading: its row list is what its pricing page states) */
  rows?: RowKey[]
  /** the first sentence under the title: what it is and how the two differ (kept to what the facts below say) */
  difference: string
  facts: Partial<Record<RowKey, Fact>>
  /** reasons to pick the OTHER tool: each follows from a fact above */
  chooseThem: string[]
  /** reasons to pick SlidesDone; `{templates}` and `{maxSlides}` are filled from our own data in lib/compare.ts (no number about us is typed here) */
  chooseUs: string[]
}

export const COMPETITORS: Competitor[] = [
  {
    slug: 'magicslides',
    priceCurrency: 'rupees',
    name: 'MagicSlides',
    title: 'Free MagicSlides Alternative: AI PPT Maker',
    alsoCalled: ['Magic Slides', 'MagicSlides AI'],
    host: 'magicslides.app',
    checkedOn: '17 December 2026',
    difference: 'MagicSlides makes Google Slides its default output and also runs as a Google Slides add-on, a Figma plugin and a Chrome extension. SlidesDone is a browser editor with its own designed templates, and Edit with AI is part of every plan, the free one included.',
    facts: {
      kind: { text: 'A web app, plus a Google Slides add-on, a Figma plugin, a Chrome extension and mobile apps. It creates presentations in Google Slides by default.', src: ['https://www.magicslides.app/pricing', 'https://www.magicslides.app/addon', 'https://www.magicslides.app/'] },
      free: { text: 'No free tier is listed on its pricing page. Its terms and refund policy mention a Free plan, but its limits are not stated.', src: ['https://www.magicslides.app/pricing', 'https://www.magicslides.app/refund-policy'] },
      paid: { text: 'In India its pricing page shows rupees: Essential ₹350, Pro ₹699 and Premium ₹1,379 a month (shown beside ₹2,758), billed monthly. Essential: 10 presentations a month of up to 10 slides. Pro: 50 presentations a month of up to 15 slides. Elsewhere it shows US dollars.', src: ['https://www.magicslides.app/pricing'] },
      inputs: { text: 'A prompt or text, PDF, Word, PowerPoint, images, MP4 video, MP3 audio, YouTube links and web links. Its features page lists YouTube videos up to 1 hour, PDFs up to 20 pages and text up to 100,000 characters.', src: ['https://www.magicslides.app/', 'https://www.magicslides.app/features'] },
      export: { text: 'Essential and Pro: PDF, PowerPoint and Google Slides. Premium: PPTX, PDF, PNG, JPG and HTML.', src: ['https://www.magicslides.app/pricing'] },
      edit: { text: 'You can edit in MagicSlides, PowerPoint or Google Slides. AI edits are listed on its Premium plan.', src: ['https://www.magicslides.app/', 'https://www.magicslides.app/pricing'] },
      languages: { text: '136+ on its home page and FAQ; its pricing cards say 100+.', src: ['https://www.magicslides.app/', 'https://www.magicslides.app/pricing'] },
    },
    chooseThem: [
      'You want the finished deck to land in Google Slides: that is its default output.',
      'You want a phone app: its pricing page lists Android and iOS apps.',
      'You work in Figma or a browser extension: it offers a Figma plugin and a Chrome extension.',
    ],
    chooseUs: [
      'You want to ask the AI to rewrite a slide without paying for a top plan: Edit with AI is on every SlidesDone plan.',
      'You want to start from one of {templates} designed templates, including animated Morph templates on the higher plans.',
      'You want a lower starting price: in India, SlidesDone\'s first paid plan costs less than its Essential plan.',
    ],
  },
  {
    slug: 'presentations-ai',
    name: 'Presentations.ai',
    host: 'presentations.ai',
    difference: 'Presentations.ai is a web platform that charges in credits per slide and per AI edit and shares one credit pool across a team on its Gold plan. SlidesDone also works with credits, and keeps the whole job (write, edit with AI, design, export) in one browser editor.',
    facts: {
      kind: { text: 'A web platform that turns ideas, documents and URLs into slide decks. It also has a Chrome extension and an API.', src: ['https://www.presentations.ai/', 'https://www.presentations.ai/ai-instructions'] },
      free: { text: 'A free Starter plan with 200 credits (400 with a work email), enough for about 20 slides (40 with a work email). No credit card is needed.', src: ['https://www.presentations.ai/pricing'] },
      paid: { text: 'Basic $9, Pro $25 and Gold $120 a month billed monthly; $7, $20 and $100 a month billed yearly. Credits are 4,000, 8,000 and 60,000 a year. US prices are the reference; the local price is shown at purchase.', src: ['https://www.presentations.ai/pricing'] },
      inputs: { text: 'A text prompt, an outline, a PDF, a Word document, an Excel sheet, a web link, a Notion page or a Markdown file.', src: ['https://www.presentations.ai/ai-presentation-maker'] },
      export: { text: 'A downloadable editable PowerPoint (.pptx) file. Its pricing page lists PowerPoint export on the Basic plan.', src: ['https://www.presentations.ai/', 'https://www.presentations.ai/pricing'] },
      edit: { text: 'An in-browser editor, and "Edit with AI" at 5 credits per action.', src: ['https://www.presentations.ai/', 'https://www.presentations.ai/pricing'] },
      languages: { text: '14+ languages.', src: ['https://www.presentations.ai/ai-presentation-maker'] },
    },
    chooseThem: [
      'You want one credit pool for a whole team: its Gold plan has unlimited seats on a shared pool.',
      'You want your logo, fonts and colours pulled from a company website: its Brand Sync does that on Pro and Gold.',
      'You start from a Notion page or a Markdown file: both are listed inputs.',
    ],
    chooseUs: [
      'You want to start from one of {templates} designed templates, including animated Morph templates on the higher plans.',
      'You want one editor for writing, AI edits and design, with Edit with AI included on the free plan.',
      'You are in India and want to pay in rupees.',
    ],
  },
  {
    slug: 'gamma',
    name: 'Gamma',
    title: 'Free Gamma Alternative for PPT',
    alsoCalled: ['Gamma AI', 'Gamma AI PPT', 'Gamma PPT'],
    host: 'gamma.app',
    difference: 'Gamma is an AI platform for presentations, documents and websites; its free plan gives 400 credits once, at sign-up. SlidesDone is built around presentations, and its free plan renews its credits every month.',
    facts: {
      kind: { text: 'A web app for presentations, documents and websites, with an API and a mobile app (US and Canada only for now).', src: ['https://help.gamma.app/en/articles/18343586-what-is-gamma-and-how-do-i-get-started', 'https://help.gamma.app/en/articles/11016450-does-gamma-have-a-mobile-app'] },
      free: { text: '400 credits at sign-up that do not refresh, and up to 10 cards per prompt. Exports made on the free plan carry a "Made by Gamma" badge.', src: ['https://help.gamma.app/en/articles/7834324-how-do-credits-work-in-gamma', 'https://help.gamma.app/en/articles/8077107-how-can-i-upgrade-my-gamma-subscription', 'https://help.gamma.app/en/articles/8022861-what-s-the-easiest-way-to-export-my-gamma'] },
      paid: { text: 'Plus, Pro and Ultra for individuals and a Business plan at $40 per member per month, billed annually. Paid plans allow up to 100 cards per prompt. Its current prices are on gamma.app/pricing.', src: ['https://help.gamma.app/en/articles/11594955-what-options-does-gamma-offer-for-business', 'https://developers.gamma.app/get-started/access-and-pricing'] },
      inputs: { text: 'A prompt, pasted text, PowerPoint (.pptx), Word, PDF, Excel and CSV files, web links and public Notion documents.', src: ['https://help.gamma.app/en/articles/11047840-how-can-i-import-slides-or-content-into-gamma'] },
      export: { text: 'PDF, PNG, PowerPoint and Google Slides. Word export is not supported.', src: ['https://help.gamma.app/en/articles/8022861-what-s-the-easiest-way-to-export-my-gamma'] },
      edit: { text: 'Edit by hand, or ask the AI for changes in plain language.', src: ['https://help.gamma.app/en/articles/18343586-what-is-gamma-and-how-do-i-get-started'] },
    },
    chooseThem: [
      'You want Google Slides as an export: PDF, PNG, PowerPoint and Google Slides are all listed.',
      'You want documents and websites as well as presentations from one tool.',
      'You need an API: Gamma has one.',
    ],
    chooseUs: [
      'You want free credits that come back every month, not once at sign-up.',
      'You want to start from one of {templates} designed templates, including animated Morph templates on the higher plans.',
      'You are in India and want to pay in rupees.',
    ],
  },
  {
    slug: 'beautiful-ai',
    name: 'Beautiful.ai',
    host: 'beautiful.ai',
    difference: 'Beautiful.ai is built around "Smart Slides" that arrange themselves as you edit, and around teams with shared libraries. SlidesDone has a permanent free plan, and visitors in India see rupee prices.',
    facts: {
      kind: { text: 'A web app for teams, with Smart Slides, and connectors for ChatGPT and Claude.', src: ['https://www.beautiful.ai/', 'https://www.beautiful.ai/product-updates'] },
      free: { text: 'No permanent free plan on its pricing page: a 14-day trial that needs a credit card. Its product-updates page (1 December 2026) announces 50 free slides with Pro features and no card.', src: ['https://www.beautiful.ai/pricing', 'https://www.beautiful.ai/product-updates'] },
      paid: { text: 'Pro $14.50 a month billed annually (its monthly price is not shown). Team $50 per user a month, or $40 billed annually. A one-month Pro option at $45.', src: ['https://www.beautiful.ai/pricing'] },
      inputs: { text: 'A prompt, pasted content, a web link or an uploaded file; an uploaded PowerPoint (30 October 2026 update).', src: ['https://www.beautiful.ai/text-to-presentation-ai', 'https://www.beautiful.ai/product-updates'] },
      export: { text: 'Editable PowerPoint export is listed on its pricing page; its home page says PDF and PPT.', src: ['https://www.beautiful.ai/pricing', 'https://www.beautiful.ai/'] },
      edit: { text: 'An in-browser editor with Smart Slides that auto-align and resize as you edit; AI rewrites slide text.', src: ['https://www.beautiful.ai/', 'https://www.beautiful.ai/text-to-presentation-ai'] },
      languages: { text: '100+ languages.', src: ['https://www.beautiful.ai/'] },
    },
    chooseThem: [
      'You want slides that re-arrange themselves as you edit: it lists 300+ Smart Slide layouts.',
      'You need team features such as shared libraries and engagement analytics: its Team plan lists them.',
      'You need SSO and audit logs: its Enterprise plan lists them.',
    ],
    chooseUs: [
      'You want a permanent free plan to try the product without a card.',
      'You want animated Morph templates on the higher plans.',
      'You are in India and want to pay in rupees.',
    ],
  },
  {
    slug: 'plus-ai',
    name: 'Plus AI',
    host: 'plusai.com',
    difference: 'Plus AI is an add-on that runs inside PowerPoint and Google Slides, so you keep working in those apps. SlidesDone is a separate browser editor that exports to PowerPoint and PDF, with a free plan.',
    facts: {
      kind: { text: 'An AI assistant that runs as an add-on inside PowerPoint and Google Slides. It also has an API and an MCP server.', src: ['https://www.plusai.com/', 'https://www.plusai.com/pricing'] },
      free: { text: 'No free plan for new users: a 7-day trial with 1,000 credits that needs a credit card.', src: ['https://www.plusai.com/pricing', 'https://guide.plusai.com/plus-ai/plans-and-billing'] },
      paid: { text: 'Per user, billed monthly: Basic $15, Pro $25, Team $40 and Max $240 a month ($10, $20, $30 and $200 a month billed annually). Generated decks are limited to 30 slides.', src: ['https://www.plusai.com/pricing', 'https://guide.plusai.com/plus-ai/troubleshooting'] },
      inputs: { text: 'A text prompt, and (on Pro and Team) PDF, Word, PowerPoint and text files; pasted text up to 120,000 characters.', src: ['https://www.plusai.com/', 'https://guide.plusai.com/ai-for-presentations/generate-a-presentation/upload-a-file'] },
      export: { text: 'It creates native PowerPoint and Google Slides files inside those apps.', src: ['https://www.plusai.com/'] },
      edit: { text: 'You edit in PowerPoint or Google Slides; its AI Agent edits a selected slide.', src: ['https://www.plusai.com/', 'https://guide.plusai.com/ai-for-presentations/ai-agent'] },
      languages: { text: '80+ languages.', src: ['https://plusai.com/features/multi-language'] },
    },
    chooseThem: [
      'You want to stay inside PowerPoint or Google Slides: it runs as an add-on there.',
      'You need an API or an MCP connector for other tools: it offers both.',
      'You need a vendor that states SOC 2 Type II: it does on its home page.',
    ],
    chooseUs: [
      'You want to try it without a credit card: SlidesDone has a free plan.',
      'You do not want to install an add-on: the editor runs in your browser.',
      'You want decks longer than 30 slides: SlidesDone Premium allows up to {maxSlides} slides per deck.',
    ],
  },
  {
    slug: 'canva',
    priceCurrency: 'rupees',
    name: 'Canva',
    title: 'Free Canva Alternative for Presentations',
    host: 'canva.com',
    checkedOn: '17 December 2026',
    rows: ['kind', 'free', 'paid', 'edit'],
    difference: 'Canva is a design platform for many kinds of designs, presentations among them. SlidesDone is built only for presentations: it writes a designed deck from your prompt or your files, and Edit with AI is part of every plan, the free one included.',
    facts: {
      kind: { text: 'A design platform with a drag-and-drop editor and 1,000+ design types, presentations among them.', src: ['https://www.canva.com/pricing/'] },
      free: { text: 'Free, ₹0: 1.6M+ templates, 4.7M+ photos, videos, graphics and audio, 1 Brand Kit (3 colours), a limited AI allowance and 5GB of cloud storage.', src: ['https://www.canva.com/pricing/'] },
      paid: { text: 'In India: Pro Lite ₹199, Pro ₹500 and Business ₹680 a month per person, each with a free trial. Its paid plans list 3.6M+ templates and 141M+ premium photos, videos, graphics and audio.', src: ['https://www.canva.com/pricing/'] },
      edit: { text: 'A drag-and-drop editor. Pro Lite lists select AI tools including resize and remove background; Pro lists AI tools (resize, translate, remove background and more).', src: ['https://www.canva.com/pricing/'] },
    },
    chooseThem: [
      'You design much more than presentations: its Free plan lists 1,000+ design types.',
      'You want a very large stock library: its paid plans list 141M+ premium photos, videos, graphics and audio.',
      'You need team admin tools: its Business plan lists collaboration and team admin tools.',
    ],
    chooseUs: [
      'You want to change a whole deck by asking in plain words: Edit with AI is on every SlidesDone plan, the free one included.',
      'You want a designed first draft from a prompt or your own files, in one of {templates} presentation templates.',
      'You only make presentations and want a tool built for them.',
    ],
  },
  {
    slug: 'slidesgo',
    priceCurrency: 'rupees',
    name: 'Slidesgo',
    title: 'Free Slidesgo Alternative: AI PPT Maker',
    host: 'slidesgo.com',
    checkedOn: '17 December 2026',
    difference: 'Slidesgo is a template library for PowerPoint and Google Slides, with an AI presentation maker that writes a deck from a topic and a theme. SlidesDone writes a designed deck from a prompt or your own files, and you keep changing it by asking: Edit with AI is part of every plan, the free one included.',
    facts: {
      kind: { text: 'A presentation template library for PowerPoint and Google Slides, with an online editor and an AI presentation maker.', src: ['https://slidesgo.com/pricing', 'https://slidesgo.com/ai/presentation-maker'] },
      free: { text: 'Free with an account: 3 AI-generated presentations and 3 template downloads a month. Free users must keep the slide that credits Slidesgo.', src: ['https://slidesgo.com/pricing', 'https://slidesgo.com/ai/presentation-maker', 'https://slidesgo.com/faqs'] },
      paid: { text: 'Premium, as shown in India: ₹189 billed monthly, or ₹749 billed once a year (shown as ₹62.42 a month). It lists no attribution required and up to 150 AI generations and 150 downloads a month.', src: ['https://slidesgo.com/pricing'] },
      inputs: { text: 'Its AI presentation maker starts from a topic and a theme; it says uploading your own images is not available yet.', src: ['https://slidesgo.com/ai/presentation-maker'] },
      export: { text: 'The AI presentation maker downloads an editable PPTX file, which it says works in PowerPoint, Google Slides or Figma.', src: ['https://slidesgo.com/ai/presentation-maker'] },
      edit: { text: 'You customise text, colours and layouts before downloading; Premium users can also use its online editor.', src: ['https://slidesgo.com/ai/presentation-maker', 'https://slidesgo.com/pricing'] },
    },
    chooseThem: [
      'You want a very large template library: its pricing page lists 30,000+ templates for Premium.',
      'You want templates made for Google Slides as well as PowerPoint.',
      'You want a low yearly price: Premium is ₹749 a year in India.',
    ],
    chooseUs: [
      'You want to change a deck by asking in plain words: Edit with AI is on every SlidesDone plan, the free one included.',
      'You want a deck built from your own PDF, Word file or YouTube video, not only from a topic.',
      'You want free PowerPoint templates to download with no account: the SlidesDone free-download templates need none.',
    ],
  },
  {
    slug: 'napkin-ai',
    name: 'Napkin AI',
    title: 'Free Napkin AI Alternative for Slides',
    host: 'napkin.ai',
    checkedOn: '23 December 2026',
    difference: 'Napkin AI is a visual communication tool: Napkin Visuals turns text into diagrams, flowcharts and infographics, and Napkin Slides, still in beta, makes presentations. SlidesDone is built around the finished presentation: it writes the deck, designs it from a template and lets you keep changing it by asking.',
    facts: {
      kind: { text: 'Two products: Napkin Visuals turns text into diagrams, flowcharts, mind maps, infographics and charts, and Napkin Slides is an AI presentation maker, shown as live in beta.', src: ['https://www.napkin.ai', 'https://www.napkin.ai/slides/'] },
      free: { text: 'A free plan at $0 forever: 500 AI credits a week, unlimited PNG and PDF export, and Napkin branding on visuals. Napkin Slides is listed as available on the Free, Plus and Pro plans.', src: ['https://www.napkin.ai/pricing', 'https://www.napkin.ai/slides/'] },
      paid: { text: 'Shown in US dollars: Plus at $9 per person a month and Pro at $22 per person a month, with a yearly option that saves 25%. Plus adds 10,000 AI credits a month and PPT and SVG export; Pro adds 30,000 credits a month. Enterprise is by contact.', src: ['https://www.napkin.ai/pricing'] },
      inputs: { text: 'Text you write, paste or import; PowerPoint, Word, PDF, HTML and Markdown files can be imported. For Slides: an idea, pasted notes, or an uploaded PDF, Word or PowerPoint file.', src: ['https://www.napkin.ai', 'https://www.napkin.ai/pricing', 'https://www.napkin.ai/slides/'] },
      export: { text: 'Visuals export as PNG and PDF on the free plan, and PPT and SVG on paid plans. Slides export as PPT, PDF, PNG or SVG, and its page says PPT exports stay editable in PowerPoint, Google Slides and Keynote.', src: ['https://www.napkin.ai', 'https://www.napkin.ai/pricing', 'https://www.napkin.ai/slides/'] },
      edit: { text: 'Everything in a visual can be edited (colours, fonts, layouts, icons). In Slides you can change a slide, rewrite a line, or ask its agent to change the whole deck at once.', src: ['https://www.napkin.ai', 'https://www.napkin.ai/slides/'] },
      languages: { text: 'Visuals and presentations in 60+ languages; its own interface is in English, French, Spanish, Italian, Korean and Portuguese.', src: ['https://www.napkin.ai'] },
    },
    chooseThem: [
      'You want diagrams, flowcharts, mind maps and infographics made from text: Napkin Visuals is built for that.',
      'You want visuals to drop into a deck you build elsewhere, with PNG and PDF export on its free plan.',
      'You want a free weekly credit allowance: its free plan lists 500 AI credits a week.',
    ],
    chooseUs: [
      'You want a tool built around the whole presentation: it writes the story, picks one of {templates} designed templates and lays out every slide.',
      'You want to ask the AI to change any slide in plain words: Edit with AI is on every SlidesDone plan, the free one included.',
      'You are in India and want to pay in rupees.',
    ],
  },
  {
    slug: 'prezi',
    name: 'Prezi',
    title: 'Free Prezi Alternative: AI Presentations',
    host: 'prezi.com',
    checkedOn: '23 December 2026',
    rows: ['kind', 'free', 'inputs', 'export', 'edit'],
    difference: 'Prezi is an interactive presentation platform known for a moving, zooming layout, with live polls, quizzes and Q&A and an AI that drafts a presentation from a prompt or files. SlidesDone drafts a conventional slide deck from a prompt or your files, designs it from a template and lets you edit it by asking.',
    facts: {
      kind: { text: 'An interactive presentation platform with live polls, quizzes and Q&A, and an AI presentation maker that turns a prompt or files into a presentation with a moving, zooming layout.', src: ['https://prezi.com', 'https://prezi.com/features/ai/'] },
      free: { text: 'Its home page says you can start creating for free without a credit card, and its AI page says you can explore every Prezi AI feature for free with AI credits. The free plan\'s limits are not stated on the pages we could read.', src: ['https://prezi.com', 'https://prezi.com/features/ai/'] },
      inputs: { text: 'A short description of the presentation, pasted text, or PDF, DOCX and PPTX files.', src: ['https://prezi.com', 'https://prezi.com/features/ai/'] },
      export: { text: 'PowerPoint (PPTX) or PDF, keeping fonts, text formatting and bullet styles. Which plans can export is not stated on the pages we could read.', src: ['https://prezi.com'] },
      edit: { text: 'You can change the text, images and layout after the draft, rearrange the outline, and use AI to lengthen, shorten, adjust or simplify text.', src: ['https://prezi.com', 'https://prezi.com/features/ai/'] },
    },
    chooseThem: [
      'You want a zooming, non-linear way to present rather than slide after slide.',
      'You want live polls, quizzes, Q&A and word clouds in the presentation: its home page lists them.',
      'You want to import a PDF, Word or PowerPoint file and have it turned into a dynamic presentation.',
    ],
    chooseUs: [
      'You want a classic slide deck you can present anywhere and export to PowerPoint, with one of {templates} designed templates.',
      'You want to ask the AI to rewrite a slide, add a chart or change the look in plain words: Edit with AI is on every SlidesDone plan.',
      'You are in India and want to pay in rupees.',
    ],
  },
  {
    slug: 'decktopus',
    name: 'Decktopus',
    title: 'Free Decktopus Alternative for AI Slides',
    alsoCalled: ['Decktopus AI'],
    host: 'decktopus.com',
    checkedOn: '23 December 2026',
    difference: 'Decktopus is an AI presentation maker with a built-in delivery coach and deck analytics, and it has no free plan: new users get free credits to make a first deck. SlidesDone has a free plan that makes and edits decks every month, with Edit with AI on every plan.',
    facts: {
      kind: { text: 'An AI presentation maker with a built-in delivery coach (Loop) and deck analytics. It also makes LinkedIn and Instagram carousels.', src: ['https://www.decktopus.com/', 'https://www.decktopus.com/pricing'] },
      free: { text: 'No free plan: its home page says new users get free credits at sign-up to create a 3-slide presentation. Its help centre says the first deck is free, but a free deck cannot be exported and carries a Decktopus watermark.', src: ['https://www.decktopus.com/', 'https://help.decktopus.com/en/articles/57-does-decktopus-provide-a-free-trial'] },
      paid: { text: 'Shown in US dollars: Pro at $9.99 a month billed yearly ($119.88 a year), $19.99 a month billed every three months, or $24.99 billed monthly, with 750 AI credits a month. Business and Enterprise plans are also listed.', src: ['https://www.decktopus.com/pricing'] },
      inputs: { text: 'A topic, notes or an uploaded file. A website address can be given to take its colours, fonts and logo, and existing PDF, PowerPoint or HTML decks can be imported.', src: ['https://www.decktopus.com/', 'https://www.decktopus.com/pricing'] },
      export: { text: 'PDF, PPT and PNG, in standard or compressed quality. A free first deck cannot be exported.', src: ['https://www.decktopus.com/', 'https://www.decktopus.com/pricing', 'https://help.decktopus.com/en/articles/57-does-decktopus-provide-a-free-trial'] },
      edit: { text: 'Edit by describing the change in a prompt, or edit text directly. Version history lets you restore an earlier version.', src: ['https://www.decktopus.com/', 'https://www.decktopus.com/pricing'] },
      languages: { text: 'Presentations in 100+ languages by writing the prompt in that language; its interface is in 7 languages.', src: ['https://www.decktopus.com/'] },
    },
    chooseThem: [
      'You want an AI coach to rehearse your delivery: Loop is part of its Pro plan.',
      'You want to see who viewed your deck: deck analytics are listed on its Pro and Business plans.',
      'You want LinkedIn or Instagram carousels from the same tool.',
    ],
    chooseUs: [
      'You want a free plan that makes and edits decks with monthly credits, not a one-time trial.',
      'You want to ask the AI to change any slide in plain words: Edit with AI is on every SlidesDone plan, the free one included.',
      'You are in India and want to pay in rupees.',
    ],
  },
  {
    slug: 'slidesgpt',
    name: 'SlidesGPT',
    title: 'Free SlidesGPT Alternative: AI PPT Maker',
    host: 'slidesgpt.com',
    checkedOn: '23 December 2026',
    rows: ['kind', 'free', 'paid', 'inputs', 'export', 'edit'],
    difference: 'SlidesGPT is an AI PowerPoint generator offered as a web app, ChatGPT apps, a Claude connector and an API, with paid plans that cap downloads each month. SlidesGPT makes the deck from text, a PDF or a YouTube link; SlidesDone also lets you keep changing the finished deck by asking, on every plan.',
    facts: {
      kind: { text: 'An AI PowerPoint generator offered as a web app (SlidesGPT Native), ChatGPT apps and GPTs, a Claude connector, an API and an MCP server.', src: ['https://slidesgpt.com/', 'https://slidesgpt.com/products'] },
      free: { text: 'A free Starter plan: create, view and share presentations. Its download and export limits on the free plan are not stated on the pages we could read.', src: ['https://slidesgpt.com/pricing'] },
      paid: { text: 'Pro at $7.49 a month on its yearly option ($89.99 billed annually) with 10 downloads a month, and Pro XL at $22.50 a month ($269.99 billed annually) with 50 downloads a month. A team plan is shown per seat in euros, and its API is usage-based.', src: ['https://slidesgpt.com/pricing'] },
      inputs: { text: 'Text prompts, text pasted from an article or blog post, PDF files and YouTube videos.', src: ['https://slidesgpt.com/', 'https://slidesgpt.com/products'] },
      export: { text: 'PowerPoint, PDF and Google Slides on its paid plans, which cap downloads each month.', src: ['https://slidesgpt.com/pricing'] },
      edit: { text: 'An outline and slide editor with custom themes and branding, and AI content suggestions.', src: ['https://slidesgpt.com/products/slidesgpt-native'] },
    },
    chooseThem: [
      'You want to make decks from inside ChatGPT or Claude: it offers apps and a connector for both.',
      'You want an API or MCP server to generate presentations from your own software.',
      'You want Google Slides as an export: its paid plans list it.',
    ],
    chooseUs: [
      'You want to ask the AI to change any slide in plain words: Edit with AI is on every SlidesDone plan, the free one included.',
      'You want to start from one of {templates} designed templates, including animated Morph templates on the higher plans.',
      'You are in India and want to pay in rupees.',
    ],
  },
  {
    slug: 'slidespeak',
    name: 'SlideSpeak',
    title: 'Free SlideSpeak Alternative for AI Slides',
    alsoCalled: ['Slide Speak'],
    host: 'slidespeak.co',
    checkedOn: '23 December 2026',
    difference: 'SlideSpeak is an AI presentation platform that also offers document summaries, AI narrated video and an API; its free plan gives 100 credits at sign-up. SlidesDone is built around presentations, and its free plan renews its credits every month.',
    facts: {
      kind: { text: 'A web-based AI presentation platform that turns a prompt, documents or a link into a deck you can open and edit in PowerPoint. It also offers document summaries, AI narrated video, translation and an API.', src: ['https://slidespeak.co/', 'https://slidespeak.co/features/create-presentations-with-ai'] },
      free: { text: 'A Free plan, "free forever", with 100 credits at sign-up that its pricing page says are usable for about 3 presentations. It includes online sharing, its AI assistant and a 50 MB file limit. Export is listed under its Premium plan.', src: ['https://slidespeak.co/pricing'] },
      paid: { text: 'Premium (1,000 credits a month) and Premium Plus (2,500 credits a month, with 90-day version history and brand kits), plus a custom Enterprise plan. Prices are in US dollars and are on its pricing page; credit top-ups are sold in bundles.', src: ['https://slidespeak.co/pricing'] },
      inputs: { text: 'An existing PowerPoint, a PDF, a Word document, an Excel spreadsheet, a website link or a plain idea. You approve the outline before the deck is built.', src: ['https://slidespeak.co/features/create-presentations-with-ai'] },
      export: { text: 'Its Premium plan lists export to PDF and PPT; its feature page names PowerPoint, PDF and Google Slides. Export on the free plan is not stated on its pricing page.', src: ['https://slidespeak.co/pricing', 'https://slidespeak.co/features/create-presentations-with-ai'] },
      edit: { text: 'Edit text, layouts, charts and images on the slide. Its AI assistant can rewrite, shorten or lengthen text, rework a slide and fix layouts.', src: ['https://slidespeak.co/features/ai-presentation-editor', 'https://slidespeak.co/features/create-presentations-with-ai'] },
      languages: { text: '150+ languages, and AI translation of a whole presentation.', src: ['https://slidespeak.co/pricing', 'https://slidespeak.co/'] },
    },
    chooseThem: [
      'You want an API or AI narrated video from a deck: its home page lists both.',
      'You want to apply your own .pptx or .potx template to the slide master: its editor page lists it.',
      'You need quiz or LMS export: its Premium plan lists SCORM export.',
    ],
    chooseUs: [
      'You want free credits that come back every month on the free plan.',
      'You want to change a whole deck by asking in plain words: Edit with AI is on every SlidesDone plan, the free one included.',
      'You want to start from one of {templates} designed templates, and to pay in rupees in India.',
    ],
  },
  {
    slug: 'slidesai',
    name: 'SlidesAI',
    title: 'Free SlidesAI Alternative for AI Slides',
    alsoCalled: ['SlidesAI.io', 'Slides AI'],
    host: 'slidesai.io',
    checkedOn: '23 December 2026',
    difference: 'SlidesAI is a web app with add-ons for Google Slides and PowerPoint, and its free plan gives 200 AI credits a month. SlidesDone is one editor for writing, designing and changing a whole deck, with Edit with AI on every plan.',
    facts: {
      kind: { text: 'A web app with add-ons for Google Slides and PowerPoint, and a ChatGPT app.', src: ['https://www.slidesai.io/', 'https://www.slidesai.io/ai-google-slides-generator'] },
      free: { text: 'A Basic plan at $0: 200 AI credits a month (unused credits expire at the end of the month), its Lite and Balanced AI models, and decks made from a topic or notes. Its pricing FAQ says up to 10 slides from a topic or notes. No card is needed to start.', src: ['https://www.slidesai.io/pricing', 'https://www.slidesai.io/'] },
      paid: { text: 'Pro and Premium plans for individuals, with more credits, longer decks, more AI models and file uploads. Prices are in US dollars on its pricing page, billed monthly or yearly.', src: ['https://www.slidesai.io/pricing'] },
      inputs: { text: 'A topic, notes or pasted text on every plan. Pro and Premium also accept a script and uploaded PDF, Word, .txt or .md files. It can also restyle an uploaded PowerPoint, keeping its wording.', src: ['https://www.slidesai.io/pricing', 'https://www.slidesai.io/'] },
      export: { text: 'In the Google Slides add-on the deck is a Google Slides file you can download from the File menu as PPTX, PDF or images. Its home page says the web app can present, share a link, or export to PowerPoint or Google Slides.', src: ['https://www.slidesai.io/ai-google-slides-generator', 'https://www.slidesai.io/'] },
      edit: { text: 'Review and edit an outline before the deck is built. Then edit each slide by hand or ask the AI, and accept or reject each AI change. Its pricing FAQ says AI edits use credits.', src: ['https://www.slidesai.io/', 'https://www.slidesai.io/pricing'] },
      languages: { text: '100+ languages, and translation of an existing deck.', src: ['https://www.slidesai.io/ai-google-slides-generator'] },
    },
    chooseThem: [
      'You work inside Google Slides: it has an add-on that creates and revises slides there.',
      'You want to accept or reject each AI change before it lands: its editor lists this.',
      'You want to restyle an existing PowerPoint: its home page lists "Improve a PowerPoint".',
    ],
    chooseUs: [
      'You want to change a whole deck by asking in plain words: Edit with AI is on every SlidesDone plan, the free one included.',
      'You want to start from one of {templates} designed templates, including animated Morph templates on the higher plans.',
      'You are in India and want to pay in rupees.',
    ],
  },
  {
    slug: 'visme',
    name: 'Visme',
    title: 'Free Visme Alternative for AI Presentations',
    alsoCalled: ['Visme AI'],
    host: 'visme.co',
    checkedOn: '23 December 2026',
    rows: ['kind', 'free', 'paid', 'inputs', 'export', 'edit'],
    difference: 'Visme is an all-in-one visual content platform with an AI presentation maker; its free plan gives 10 AI credits a month. SlidesDone is built only for presentations, with Edit with AI on every plan.',
    facts: {
      kind: { text: 'An all-in-one visual content platform. Its AI presentation maker writes an outline from your prompt, then a design, and opens the result in the Visme editor.', src: ['https://www.visme.co/ai-presentation-maker/', 'https://support.visme.co/ai-creation-studio-how-to-create-a-presentation-with-ai-from-a-prompt/'] },
      free: { text: '$0 with no time limit: unlimited projects, up to 50 slides per project and 10 AI credits a month. The free plan has no downloads or public sharing, and published or embedded content carries a "Made with Visme" watermark.', src: ['https://www.visme.co/pricing/'] },
      paid: { text: 'Starter $12.25 a month per user and Business $24.75 a month per user, both billed yearly in US dollars, with 200 and 500 AI credits a month. Student ($48 a year) and Educator ($96 a year) plans, and a custom Enterprise plan.', src: ['https://www.visme.co/pricing/'] },
      inputs: { text: 'A prompt, with slide count, visual style, audience and tone. Its product page also lists one PDF or Word file or one web link per chat.', src: ['https://support.visme.co/ai-creation-studio-how-to-create-a-presentation-with-ai-from-a-prompt/', 'https://www.visme.co/ai-presentation-maker/'] },
      export: { text: 'Starter downloads JPG, PNG and PDF; Business adds PPTX, MP4, GIF and HTML5. Its help article says transitions and animated graphics are not kept in an exported PPTX, and custom fonts may not carry over.', src: ['https://www.visme.co/pricing/', 'https://support.visme.co/how-to-export-your-project-in-editable-pptx-format/'] },
      edit: { text: 'Edit every element in the Visme editor, with AI tools such as an AI writer, image generator, AI touch-up and resize. "My Brand" applies your fonts, colours and logo.', src: ['https://www.visme.co/ai-presentation-maker/', 'https://support.visme.co/ai-creation-studio-how-to-create-a-presentation-with-ai-from-a-prompt/'] },
    },
    chooseThem: [
      'You make infographics, videos or other visual content as well as presentations: it describes itself as an all-in-one visual content platform.',
      'You want video, GIF or HTML5 downloads: its Business plan lists them.',
      'You are a student or educator: it lists Student and Educator plans.',
    ],
    chooseUs: [
      'You want free credits to make and edit decks with AI every month.',
      'You want to change a whole deck by asking in plain words: Edit with AI is on every SlidesDone plan, the free one included.',
      'You are in India and want to pay in rupees.',
    ],
  },
  {
    slug: 'presenti-ai',
    name: 'Presenti AI',
    title: 'Free Presenti AI Alternative: AI PPT Maker',
    alsoCalled: ['Presenti'],
    host: 'presenti.ai',
    checkedOn: '23 December 2026',
    rows: ['kind', 'free', 'paid', 'inputs', 'export', 'edit'],
    difference: 'Presenti AI is a browser-based AI presentation maker whose free plan allows up to 15 slides per file; Word, PDF and TXT imports need a paid plan. SlidesDone has Edit with AI on every plan, and visitors in India see rupee prices.',
    facts: {
      kind: { text: 'A browser-based AI presentation maker: start from a topic or an imported file, get an AI outline and slides, then edit them online. No download or install.', src: ['https://presenti.ai/', 'https://presenti.ai/price/'] },
      free: { text: 'A Free plan at $0: up to 15 slides per file, basic AI models and limited AI presentation credits. Markdown and XMind files can be used on it; Word, PDF and TXT imports need a paid plan.', src: ['https://presenti.ai/price/', 'https://presenti.ai/'] },
      paid: { text: 'Plus $6, Pro $8 and Ultra $16 a month when billed yearly (dollars), with up to 25, 50 and 75 slides per file and 15,000, 30,000 and 60,000 credits per seat a month. Enterprise is by quote. Its price FAQ says yearly plans may be refunded within 7 days of purchase and monthly plans are not refundable.', src: ['https://presenti.ai/price/'] },
      inputs: { text: 'A topic or prompt, pasted text or notes, Markdown and XMind files (free), and on paid plans TXT, Word and PDF files up to 15,000 words. An existing .pptx up to 100 MB can be redesigned.', src: ['https://presenti.ai/', 'https://presenti.ai/price/'] },
      export: { text: 'Its paid plans list editable PowerPoint (.pptx) and PDF downloads, and its perks list also names PNG and JPG. Export on the free plan is not stated.', src: ['https://presenti.ai/price/', 'https://presenti.ai/'] },
      edit: { text: 'Change headings, layouts and images and adjust text, colours and typography online; teammates can edit together. It lists smart layout and rewriting features and a "Redesign" flow.', src: ['https://presenti.ai/', 'https://presenti.ai/price/'] },
    },
    chooseThem: [
      'You want to redesign an existing PowerPoint: its home page lists redesigning a .pptx up to 100 MB.',
      'You want a low entry price: its Plus plan lists $6 a month when billed yearly.',
      'You start from Markdown or a mind map: both are listed as free imports.',
    ],
    chooseUs: [
      'You want to change a whole deck by asking in plain words: Edit with AI is on every SlidesDone plan, the free one included.',
      'You want to start from one of {templates} designed templates, including animated Morph templates on the higher plans.',
      'You are in India and want to pay in rupees.',
    ],
  },
  {
    slug: 'slidespilot',
    name: 'SlidesPilot',
    title: 'Free SlidesPilot Alternative: AI PPT Maker',
    alsoCalled: ['Slides Pilot'],
    host: 'slidespilot.com',
    checkedOn: '23 December 2026',
    rows: ['kind', 'free', 'paid', 'inputs', 'export', 'edit'],
    difference: 'SlidesPilot is an AI presentation agent that builds a deck from source files, and it also offers tools to compress, merge and convert PPT files. SlidesDone is built for making and editing presentations, with Edit with AI on every plan.',
    facts: {
      kind: { text: 'An AI presentation agent for source-to-presentation work. Its home page also lists tools for compressing, merging and converting PPT files, plus summarisers and flashcard and quiz makers.', src: ['https://www.slidespilot.com/'] },
      free: { text: 'A Free plan at $0 with limited AI credits, online sharing, basic colour themes and AI models, and no SlidesPilot branding. No credit card is needed to create an account.', src: ['https://www.slidespilot.com/app/plans', 'https://www.slidespilot.com/'] },
      paid: { text: 'Starter $6, Plus $15 and Pro $23 a month when billed yearly ($72, $180 and $280 a year), with 300, 1,000 and 2,500 AI credits a month, up to 200 slides per presentation and a 3-day money-back guarantee. Prices are in US dollars.', src: ['https://www.slidespilot.com/app/plans'] },
      inputs: { text: 'PDFs, Word documents, existing PowerPoint files, web pages, YouTube videos, images, audio files, pasted text or notes, or a topic prompt. Uploads of PDF, Word or PPT are listed up to 50 MB, and up to 10 sources per presentation on paid plans.', src: ['https://www.slidespilot.com/', 'https://www.slidespilot.com/app/plans'] },
      export: { text: 'Download an editable PPTX, continue in PowerPoint or Google Slides, export to PDF or PNG, or present online. Its plans page lists downloads as PowerPoint, Google Slides, PDF or PNG on its paid plans.', src: ['https://www.slidespilot.com/', 'https://www.slidespilot.com/app/plans'] },
      edit: { text: 'Refine content and design in the app; its AI agent refines content, structure, layout and design as the deck develops. Built-in or custom themes control fonts, colours, backgrounds and logos.', src: ['https://www.slidespilot.com/'] },
    },
    chooseThem: [
      'You also need to compress, merge or convert PPT files: its home page lists those tools.',
      'You want PNG or Google Slides as an output: its home page lists both.',
      'You start from a YouTube video or a web page: both are listed as inputs.',
    ],
    chooseUs: [
      'You want the free plan\'s monthly credits and limits stated on one pricing page.',
      'You want to change a whole deck by asking in plain words: Edit with AI is on every SlidesDone plan, the free one included.',
      'You want to start from one of {templates} designed templates, and to pay in rupees in India.',
    ],
  },
]

export const competitorBySlug = (slug: string) => COMPETITORS.find((c) => c.slug === slug)
/** the day a tool's facts were read */
export const checkedLabel = (c: Competitor) => c.checkedOn ?? CHECKED_ON_LABEL
/** the rows a tool is compared on */
export const rowsOf = (c: Competitor) => ROWS.filter(([k]) => !c.rows || c.rows.includes(k))
