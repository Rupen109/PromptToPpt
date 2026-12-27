# How SlidesDone gets traffic and users: growth plan (2026-12-17)

For the owner. Evidence:
- `scratchpad` research of 2026-12-17: about 60 searches through a search-engine proxy, not Google rankings.
- Competitors' own pages.
- Third-party traffic estimates (Semrush public pages, November 2026), quoted as estimates.
- The keyword work in `keyword-status-2026-12-17/`.

## 1. Where competitors get their visitors

| Company | How it gets search traffic (estimates, Nov 2026) |
|---|---|
| **MagicSlides** (Indian, bootstrapped; Accel backs Presentations.AI) | Says SEO brings about **80% of new users**. It runs 19 free "X to PPT" tools in ~14 languages, many "N topics for X" blog posts, public decks at /presentation/…, and comparison pages, written by 4+ full-time writers. |
| **Plus AI** | **29 free tools**, each in ~5 languages (YouTube, Word, Wikipedia, URL to PPT, speaker notes, summariser, idea generator, compressor). ~46% of its traffic is Google organic. |
| **Presentations.ai** | 13 "/tools/X-to-ppt" pages in ~8 languages. **India is its #2 country (18%).** |
| **Gamma** | 22M visits a month, India #2 (9.8%). A huge "/explore" guides hub in ~20 languages, written for AI-assistant answers. |
| **PPT.ai** | 35% of its US search traffic comes from the word "slidesgo", through pages named after Slidesgo. |
| **SlidesCarnival / Slidesgo** | Free template category and tag pages ("google slides templates free", "biology templates"). |

**The pattern:**
- One page per thing people want to convert ("X to PPT"), each copied into several languages.
- Topic lists that send readers into the generator ("PPT topics for engineering students" → "make this PPT").
- Public decks and templates for each topic.
- Comparison pages.

**SlidesDone today:** slidesdone.app did not appear in any of the ~60 searches. The site is six weeks old, the SEO release went out today, and nobody links to us yet.

## 2. What to do, in order (each step is something I can build unless marked "owner")

### A. This week: quick wins on what we already have

1. **YouTube to PPT that takes a link.** Today our tool makes people copy the transcript by hand, and every competitor takes a pasted YouTube link. Move it to `/free-tools/youtube-to-ppt`, with a permanent redirect from the old address. "youtube to ppt" is one of the most-searched tool phrases, and MagicSlides and Plus AI hold it.
2. **Matching web addresses:**
   - `/free-tools/text-to-ppt`, from script-to-slides;
   - `/free-tools/video-to-ppt`, from video-to-slides.

   Both get permanent redirects, so nothing breaks. The words in the address are a ranking signal.
3. **Publish the pricing article** (draft ready: see §4).
4. **Owner:**
   - In Google Search Console: request indexing of the home page and submit the sitemap.
   - Verify Bing Webmaster Tools.
   - Publish the MagicSlides article (it is a draft).

### B. Next 2–3 weeks: new free tools (the biggest traffic lever)

Each tool is one page on a shared tool template that reuses what the product already does. They are free to use, and signing up gives the full deck.

| Tool (search phrase) | Who ranks today | We have the engine? | Priority |
|---|---|---|---|
| **Word to PPT** | Plus AI, SlidesAI, Presentations.ai, MagicSlides | Yes (we read Word files) | High |
| **Excel to PPT** | Presentations.ai, Felo, MagicSlides | Yes (AI data visuals are built) | High |
| **ChatGPT to PPT** (paste ChatGPT's answer, get a deck) | **No real tool ranks**: an open gap | Yes (the text-to-PPT engine) | High |
| **AI speaker notes generator** | Mostly Plus AI alone | Yes (we write speaker notes) | High |
| **Presentation topic / idea generator** | Plus AI, HubSpot, Fotor | Yes (the outline step) | High |
| **Image / JPG to PPT** | Kimi, MagicSlides, PPT.ai | Yes (we read pictures of notes) | High |
| **URL / Wikipedia to PPT** | Plus AI, Presentations.ai, MagicSlides | Yes (safe link reading and Wikipedia research exist) | Medium |
| **Notes to PPT**, **PPT summarizer**, **PPT translator** | Mixed, weak sites | Mostly yes | Medium |
| **Compress / merge PowerPoint** | Plus AI and SlidesAI next to Adobe | New, small | Medium |

Then copy the best five into **Hindi** (Canva uses a Hindi address for its PDF-to-PPT page), and later into Spanish, Portuguese and Indonesian, the next largest countries for these tools.

### C. Weeks 2–6: content that brings students and India

1. **A "PPT topics" hub** (`/ppt-topics`) with pages by stream:
   - engineering (CSE, ECE, mechanical, civil);
   - MBA, B.Com, science;
   - school classes 6–12;
   - **PPT topics in Hindi**.

   **Every topic has a "Make this PPT" button that opens the generator with the topic filled in.** The search results for "seminar topics for engineering students", "ppt topics for engineering students" and "ppt topics in hindi" are weak and dated (SlideShare, filler pages); only MagicSlides and Visme compete.
2. **"PPT on [topic]" pages:**
   - our 217 topic decks become `/ppt/{topic}` pages: view online, free PPTX download, and "make your own version";
   - there is a quality gate (minimum slides and words) and thin pages are kept out of the index;
   - SlideEgg and MagicSlides rank this way ("ppt on global warming", "artificial intelligence ppt for students").
3. **Template subject and occasion tag pages** across the 232 templates (biology, business, thank-you slide, farewell and so on), each with the free downloads.
4. **"How to make a PPT on mobile" / "mobile se PPT kaise banaye":** the search results are weak (Cashify, help pages).
5. **The blog, one article a day** (already running), now aimed at the rows above instead of general topics.

**Not worth chasing now**, because Microsoft, Adobe, HubSpot and Canva own them:
- "how to make a presentation"
- "how to end a presentation"
- "pitch deck examples"
- "ppt to pdf"
- "ppt to video"

### D. Ongoing, outside the site (owner; I prepare everything)

These move the big keywords, because they build trust in our name:
- **Product Hunt launch.** A Product Hunt page ranks #1 for "ai ppt maker free no watermark no login".
- **G2 and Capterra** "AI Presentation Tools", plus 3–5 real user reviews.
- **There's An AI For That**, **AlternativeTo** (as an alternative to Gamma, MagicSlides and Canva) and **SourceForge**.
- **YouTube:**
  - short demos such as "YouTube video to PPT in 1 minute", "PDF to editable PPT", "Edit with AI" and "free Morph template";
  - Hindi versions too;
  - YouTube mentions are the strongest signal for AI-assistant answers.
- **Reddit and Quora:** honest answers as the maker, in threads asking "best free AI PPT maker for students" or "gamma alternative".
- **Indian student and ed-tech blogs** (Masai, Jaro, Analytics Vidhya, IIDE) and "best AI presentation maker" lists (Zapier, HubSpot, Geekflare, Beebom): ask to be included.

## 3. How we will measure it

Every two weeks, and fully on **2027-01-09**, re-export Search Console and compare with the 2026-12-07 baseline:
- impressions and clicks per page, especially the tools and /free-ppt-templates;
- position for "youtube to ppt", "word to ppt", "ppt topics for engineering students", "free ppt templates", "slidesdone";
- indexed pages;
- sign-ups by source page (the signup source tracking is already built).

**Honest expectation:**
- New tool pages and topic pages usually start getting impressions within 2–6 weeks, and clicks follow as positions rise.
- The big head terms take months and depend on the outside steps (D).

## 4. The pricing article

Draft: `services/api/src/content/blog/ai-presentation-maker-pricing.ts` (a draft; the owner reviews and publishes).

The angle: **SlidesDone gives more for less, in rupees.**
- Free plan with Edit with AI.
- Pro at ₹300 a month (₹2,880 a year) with 15-slide decks and PowerPoint export.
- Compared with MagicSlides in rupees (₹350, AI edits only at ₹1,379).
- Compared with the tools that charge in US dollars or have no free plan (Beautiful.ai, Plus AI, Decktopus).

Every competitor price is read from its own pricing page and dated 17 December 2026.
