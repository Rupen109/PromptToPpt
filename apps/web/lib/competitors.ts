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
  /** its own domain: every source of its facts must be on it */
  host: string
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
    name: 'MagicSlides',
    host: 'magicslides.app',
    difference: 'MagicSlides makes Google Slides its default output and also runs as a Google Slides add-on, a Figma plugin and a Chrome extension. SlidesDone is a browser editor with its own designed templates, and Edit with AI is part of every plan, the free one included.',
    facts: {
      kind: { text: 'A web app, plus a Google Slides add-on, a Figma plugin, a Chrome extension and mobile apps. It creates presentations in Google Slides by default.', src: ['https://www.magicslides.app/pricing', 'https://www.magicslides.app/addon', 'https://www.magicslides.app/'] },
      free: { text: 'No free tier is listed on its pricing page. Its terms and refund policy mention a Free plan, but its limits are not stated.', src: ['https://www.magicslides.app/pricing', 'https://www.magicslides.app/refund-policy'] },
      paid: { text: 'Essential $8, Pro $16 and Premium $29 a month, billed monthly. Essential: 10 presentations a month of up to 10 slides. Pro: 50 presentations a month of up to 15 slides. No yearly price is shown on the page.', src: ['https://www.magicslides.app/pricing'] },
      inputs: { text: 'A prompt or text, PDF, Word, PowerPoint, images, MP4 video, MP3 audio, YouTube links and web links. Its features page lists YouTube videos up to 1 hour, PDFs up to 20 pages and text up to 100,000 characters.', src: ['https://www.magicslides.app/', 'https://www.magicslides.app/features'] },
      export: { text: 'Essential and Pro: PDF, PowerPoint and Google Slides. Premium: PPTX, PDF, PNG, JPG and HTML.', src: ['https://www.magicslides.app/pricing'] },
      edit: { text: 'You can edit in MagicSlides, PowerPoint or Google Slides. AI edits are listed on its Premium plan.', src: ['https://www.magicslides.app/', 'https://www.magicslides.app/pricing'] },
      languages: { text: '136+ on its home page and FAQ; its pricing cards say 100+.', src: ['https://www.magicslides.app/', 'https://www.magicslides.app/pricing'] },
    },
    chooseThem: [
      'You want the finished deck to land in Google Slides: that is its default output.',
      'You want the lowest monthly price: its Essential plan is $8 a month for 10 presentations.',
      'You work in Figma or a browser extension: it offers a Figma plugin and a Chrome extension.',
    ],
    chooseUs: [
      'You want to ask the AI to rewrite a slide without paying for a top plan: Edit with AI is on every SlidesDone plan.',
      'You want to start from one of {templates} designed templates, including animated Morph templates on the higher plans.',
      'You are in India and want to pay in rupees.',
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
]

export const competitorBySlug = (slug: string) => COMPETITORS.find((c) => c.slug === slug)
