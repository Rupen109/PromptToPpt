import type { BlogArticle } from './index.ts'

/**
 * "SlidesDone pricing" (owner's request, 2026-12-17: "by the pricing we have to beat our competitors"). SlidesDone first; every competitor fact was read on that
 * company's own pricing page on 2026-12-17 (scratchpad pricing research: MagicSlides in rupees from an Indian connection; Beautiful.ai, Plus AI and Decktopus in US
 * dollars, as their pages show them). SlidesDone figures come from the plan data (services/api/src/billing/seed.ts). No exchange rates: each price is as its page shows it.
 */
const article: BlogArticle = {
  slug: 'slidesdone-pricing',
  title: 'SlidesDone Pricing: A Free AI Presentation Maker, with Plans from ₹300',
  summary: 'Every SlidesDone plan in rupees, what each one includes, and how the price compares: a free plan with Edit with AI, and Pro at ₹300 a month.',
  seoTitle: 'SlidesDone Pricing: Free, Plans from ₹300',
  seoDescription: 'SlidesDone pricing in rupees: a free AI presentation maker with Edit with AI, and paid plans from ₹300 a month with PowerPoint export. Checked December 2026.',
  tags: ['pricing', 'ai presentations', 'comparisons'],
  coverUrl: '/blog-media/slidesdone-pricing/cover.jpg',
  coverAlt: 'A gold rupee coin labelled free plan to start, beside three plan cards: Pro 300, Gold 700 and Premium 1,300 rupees a month',
  featured: false,
  sortOrder: 7,
  plannedFor: '2026-12-17',
  pricesCheckedOn: '17 December 2026',
  authorName: 'Rupen Bhimani',
  body: `An AI presentation maker should not cost more than the presentations it saves you. SlidesDone starts free, its paid plans start at ₹300 a month, and the one feature that matters most after the first draft, **Edit with AI**, is on every plan, the free one included.

Here is every plan, what it includes, and how the price compares.

## SlidesDone plans at a glance

| | Free | Pro | Gold | Premium |
|---|---|---|---|---|
| Price a month | **₹0** | **₹300** | **₹700** | **₹1,300** |
| Price a year | ₹0 | ₹2,880 | ₹6,720 | ₹12,480 |
| Credits a month | 150 | 1,150 | 2,000 | 3,700 |
| Decks a month | 5, up to 10 slides | 15, up to 15 slides | 50, up to 25 slides | 150, up to 100 slides |
| Edit with AI | **Yes** | **Yes** | **Yes** | **Yes** |
| Download | | PowerPoint, PDF, JPG | Every format | Every format |
| Brand kits and Morph animation | | | Yes | Yes |

Paying for a year costs the same as about ten months. Outside India, the same plans are shown in US dollars: Pro is $10 a month or $96 a year.

## What you get on every plan

- **Edit with AI.** Change any slide by asking in plain words: *make slide 3 shorter*, *turn this into a timeline*, *use our brand colours*, *translate the deck into Hindi*. See the [Edit with AI guide](/guides/edit-with-ai).
- **Designed templates**, including [free PowerPoint templates you can download](/free-ppt-templates) with no account.
- **Decks from your own material**: a prompt, a PDF, Word or PowerPoint file, a web link or a YouTube video.
- **More than 100 languages.**
- **No card to start.** The free plan is free every month, not a trial.

## How SlidesDone compares on price

| | SlidesDone | MagicSlides | Beautiful.ai | Plus AI | Decktopus |
|---|---|---|---|---|---|
| Free plan | **Yes, every month, with Edit with AI** | Not shown on its pricing page | No: a 14-day trial that needs a card | No: a 7-day trial that needs a card | Not listed |
| First paid plan | **₹300 a month** | ₹350 a month | $14.50 a month, billed yearly | $10 a month a user, billed yearly | $9.99 a month, billed yearly |
| Editing a deck with AI | **On every plan** | "AI edits" listed on Premium, ₹1,379 a month | Paid plans | Paid plans | Paid plans |
| Charged in India in | **Rupees** | Rupees | US dollars | US dollars | US dollars |

Prices as shown on each company's own pricing page on 17 December 2026; MagicSlides shows rupees to visitors in India, the others show US dollars.

**What this means for you:**

- **To try it properly, free:** SlidesDone gives you 5 decks every month, with Edit with AI, and no card.
- **For a first paid plan in rupees:** SlidesDone Pro is ₹300 a month with up to 15 slides a deck and PowerPoint, PDF and JPG downloads.
- **To keep improving a deck by asking:** that is on every SlidesDone plan, not only the top one.

## Which plan is right for you

- **Free**: students and anyone trying SlidesDone. Make decks and change them with AI in the browser; presenting, sharing and downloading come with a paid plan.
- **Pro (₹300)**: people who present every week and need the PowerPoint or PDF file.
- **Gold (₹700)**: teams and founders who want their brand kit on every deck, Morph animation and more decks a month.
- **Premium (₹1,300)**: heavy use, the longest decks and the most credits.

You can see every plan, and pay in rupees, on the [pricing page](/pricing). Comparisons with other tools are on our [alternatives page](/alternatives).

## The bottom line

SlidesDone is free to start and every plan includes Edit with AI. When you need the PowerPoint file, Pro costs ₹300 a month, charged in rupees. [Start free](/signup?from=blog-slidesdone-pricing).

*Prices as shown on each company's own pricing page on 17 December 2026; they change, so check before you buy. Product names are trademarks of their owners.*`,
}
export default article
