import type { Faq } from './seo'
import { PAY_FAQ_ANSWER } from './payments'

/**
 * The questions people (and AI assistants) ask about SlidesDone. Each answer starts with the direct answer, then adds detail, and only states what the product does today.
 * The same list feeds the visible FAQ, the FAQPage structured data and /llms.txt, so the three can never disagree.
 */
export const GENERAL_FAQS: readonly Faq[] = [
  {
    q: 'What is SlidesDone?',
    a: 'SlidesDone (slidesdone.app) is an AI presentation maker, free to start, and a presentation AI that lets you make a presentation with AI from a topic or a file: an AI presentation generator and builder (an AI PPT maker and AI slide deck generator), so your presentation is done in minutes. You describe a topic, or add a PDF, Word, Excel, PowerPoint, email, web link, Google Doc or YouTube video, and it builds a designed, editable slide deck in seconds. You can then edit every slide in your browser, ask the AI to change slides, share the deck, and export it on paid plans.',
  },
  {
    q: 'Is SlidesDone the same as Slidesgo, SlidesAI or the SlideDone add-in?',
    a: 'No. SlidesDone (slidesdone.app, also written Slides Done) is its own AI presentation maker. It is not affiliated with Slidesgo, SlidesAI, the SlideDone PowerPoint add-in or any other product with a similar name. To be sure you are on the right site, check the address: slidesdone.app.',
  },
  {
    q: 'How do I make a presentation with AI?',
    a: 'Type what the presentation is about on the SlidesDone home page, optionally attach files or links as sources, choose the language, and press Create. The AI writes the slides and picks a matching template. Then open the editor to change any text, picture or layout, or use the AI assistant to edit by chat.',
  },
  {
    q: 'Is SlidesDone free?',
    a: 'Yes, you can start for free with monthly credits and no card. Edit with AI is included on the free plan too. Paid plans add export, presenting and share links, more credits and longer decks; Premium also lets you choose the AI model. The pricing page always shows the current plans and limits.',
  },
  {
    q: 'Which files and sources can I turn into a presentation?',
    a: 'PDF (up to 10 MB and 100 pages), Word, Excel and CSV (up to 15 MB each), PowerPoint (up to 15 MB), emails (up to 10 MB), text and Markdown (up to 1 MB), pictures (up to 8 MB), website links, Google Docs, Sheets and Slides links, YouTube links, and audio or video. You can attach several sources to one deck. Scanned, image-only PDFs are not supported yet.',
  },
  {
    q: 'Can I make a new presentation in the same design as my own PowerPoint?',
    a: 'Yes, on the Pro, Gold and Premium plans. On the home page choose Use a file\'s design, then upload a PowerPoint (.pptx) or a PDF (up to 15 MB). The new presentation keeps the file\'s colours, fonts, backgrounds and slide layouts. Then either the AI writes the words for your topic, or you get the slides with empty "Add your title" boxes and type the content yourself. The words and photos of the original file are never copied. A PDF works when it has real text (made in PowerPoint, Google Slides, Canva or Keynote): each page is rebuilt from what it draws, so boxes and spacing are close to the original but not exact, and PDFs that are only pictures of pages, or portrait documents, are refused with the reason. A font the editor does not have is replaced by the nearest one it has (the app tells you which), so lines can wrap a little differently. Charts from a PowerPoint file stay in place and style but never keep the original\'s numbers: they carry figures you gave in your request, or clearly marked sample data to edit. Tables keep their shape with empty cells.',
  },
  {
    q: 'Are the exported presentations really 100% editable in PowerPoint?',
    a: 'Yes. Every slide is built from real text boxes, shapes, charts and tables, not flattened pictures, which is what makes a PowerPoint export editable. Export is part of every paid plan: Pro exports PPTX, PDF and JPG, and Gold and Premium add PNG and HTML; check the pricing section for exactly what each plan includes.',
  },
  {
    q: 'Can I build a presentation myself without AI?',
    a: 'Yes. Choose Create from scratch, pick a slide size and a look, and build with the editor toolbar: text, shapes, tables, charts, pictures from your computer or the media library, and backgrounds. It uses no AI credits.',
  },
  {
    q: 'How many templates are there?',
    a: `Designer-made templates for pitch decks, sales, marketing, strategy, education, reports and more, in light and dark. A selection is free and the rest are on paid plans. The AI picks a template that fits your topic, and you can change its colours and fonts in the editor.`,
  },
  {
    q: 'Is my sensitive financial model or confidential pitch IP safe?',
    a: 'Your presentations and uploaded sources are private to your account. To write your slides, the text of your prompt and sources is sent to the AI model provider that generates them. We never put your prompts, files or slide content into analytics tools, and you can delete any presentation or source at any time.',
  },
]

/**
 * The five a visitor asks before trying it: what it is, how, the price, PowerPoint, their data. Shown on the home page and the AI PPT maker page (each page keeps
 * at most five questions); the FAQ page and /llms.txt keep every question.
 */
const ESSENTIAL = ['What is SlidesDone?', 'How do I make a presentation with AI?', 'Is SlidesDone free?', 'Are the exported presentations really 100% editable in PowerPoint?', 'Is my sensitive financial model or confidential pitch IP safe?']
export const ESSENTIAL_FAQS: readonly Faq[] = ESSENTIAL.map((q) => {
  const f = GENERAL_FAQS.find((x) => x.q === q)
  if (!f) throw new Error(`lib/faq.ts: the essential question "${q}" is not in GENERAL_FAQS`)
  return f
})

/** Questions about cost, shown on the pricing page. */
export const PRICING_FAQS: readonly Faq[] = [
  {
    q: 'What does SlidesDone cost?',
    a: 'SlidesDone has a free plan and paid Pro, Gold and Premium plans, billed monthly or yearly (yearly costs less per month). The current prices are shown on this page.',
  },
  {
    q: 'What are credits?',
    a: 'Credits pay for the AI work: writing slides, editing with AI, making pictures and researching. Each plan includes a monthly amount of credits, and the app shows how many you have left.',
  },
  {
    q: 'Can I cancel any time?',
    a: 'Yes. Cancel from the billing page whenever you like and you keep your plan until the end of the period you paid for.',
  },
  {
    q: 'Which payment methods can I use?',
    a: PAY_FAQ_ANSWER, // lib/payments.ts: the same wording as the pricing cards and /pricing/india
  },
]
