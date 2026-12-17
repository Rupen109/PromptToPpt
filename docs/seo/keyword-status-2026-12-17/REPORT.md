# Where SlidesDone ranks, and how we get to the top: keyword status report (2026-12-17)

For the owner. Evidence files in this folder:
- `serp-research.md`: who ranks for each keyword, from a search-engine proxy, not Google;
- `onsite-audit.md`: all 303 live pages and the code, keyword by keyword, with file:line references.

The Search Console numbers come from `../gsc-baseline-2026-12-07.md`, the owner's export.

## 1. The short answer

- **Today we are not on page 1 for any of the keywords you listed.** In Google (Search Console, 3 Nov to 5 Dec) the site averaged **position 39**: 1,353 impressions and 9 clicks in its first month.
  - "ai ppt maker" sits at about position 50.
  - "pdf to ppt free" sits at about position 53.
  - Only the brand ("slide done") and a few template pages are near the top: Release Notes at 6.6, Vision 2030 at 4.4.
  - In the second search index we checked, which is the kind Bing-fed AI assistants use, **slidesdone.app does not appear at all**, not even for our own name.
- **The pages themselves are mostly in good shape.**
  - All 303 pages are server-rendered.
  - Each has a unique title, description and H1, with clean structured data.
  - AI crawlers are allowed.
  - 8 of the 18 keywords already have a well-built target page.
  - We are not missing "SEO tags".
- **What holds us back is mostly authority, plus three fixable gaps on our side.**
  1. **Authority.** The site is six weeks old and almost nobody links to it or mentions it. No directory, review site or "best AI presentation maker" list names SlidesDone, and those lists are exactly what Google ranks and what ChatGPT, Gemini and Perplexity quote.
  2. **Internal links.** The header menus that link our 10 free-template collections only build their links when someone opens them, so Google never sees those links. The home page and all 217 template pages link to none of the 10 collection pages.
  3. **Missing words.** No page uses "free AI slides", "AI slide generator" or "free slide templates". Our main pages never say "free" in their titles, and the Indian phrasing "ppt" appears on none of our template pages.
- **"100% top" honestly:** nobody can promise a Google position.
  - The biggest terms ("ai presentation maker", "free presentation templates", "free ppt templates") are held by Microsoft, Adobe, Canva, Gamma and others with years of links. A new site does not pass them in weeks.
  - What we *can* do is win the reachable keywords first, build authority, and climb from there. The plan below is how to do that properly, and every step is measurable in Search Console.

## 2. Keyword by keyword

Each keyword gets two judgements:
- **Our page:** is there a page built for it?
- **Can we reach page 1:** how hard the competition is, for a six-week-old site.

| Keyword | Our target page | Our page | Who holds page 1 | Reach page 1? |
|---|---|---|---|---|
| ai ppt maker | /ai-ppt-maker | ✅ good | Microsoft, QuillBot, WPS, app stores | Hard (6–12 months, needs authority) |
| ai ppt maker free | /ai-ppt-maker | ⚠️ no "free" | QuillBot, WPS, Fotor, Felo (also a Hindi page) | Hard; easier with Indian phrasing |
| ai presentation maker | home | ✅ good | Microsoft, Adobe, plus lists (Zapier, HubSpot, ClickUp) | Very hard as a page; reachable by being **in those lists** |
| ai presentation maker free | home | ⚠️ no "free" | Gamma's own list, Slidesgo, Visme, HubSpot | Hard |
| free ai slides | **none** | ❌ missing | Tech & Learning, Slidesgo, Visme, There's An AI For That | Medium with a page and a directory listing |
| ai slide generator (free) | **none** (one mention on home) | ❌ missing | Visme, Template.net, Slidesgo, Piktochart | Hard |
| ai powerpoint generator | /ai-ppt-maker | ⚠️ in the description only | Microsoft, Genspark, Template.net | Hard |
| free ppt templates | /templates | ⚠️ never says "ppt" | Prezi, Envato, WPS, Template.net, roundups | Very hard (head term) |
| free presentation templates | /templates | ✅ good | Adobe, Microsoft, Canva, Kapwing, Visme | Very hard (head term) |
| free slides templates | **none** | ❌ missing | Adobe, Template.net, Linearity; spam ranks mid-page | Medium–hard |
| free morph templates / morph powerpoint templates free | /morph-animation-templates | ⚠️ no "free" (Morph is Gold/Premium) | SlideModel and Envato (paid), plus **spam pages** | **Best opening, if we have a free offer** (decision 2) |
| free marketing presentation templates | /free-templates/marketing-… | ✅ good | Kapwing, Template.net, Adobe; stale 2022 lists | **Medium, reachable** |
| free sales presentation templates | /free-templates/sales-… | ✅ good | Adobe (many country versions), Kapwing, SlidesCarnival | Medium |
| free pitch deck templates | /free-templates/pitch-deck-… | ✅ good | Adobe, ClickUp, DocSend, Gamma | Hard |
| free business presentation templates | /free-templates/business-strategy-… | ⚠️ the URL and heading say "business strategy" | Adobe (including an India page), Microsoft | Hard |
| technology presentation templates (free) | /free-templates/technology-… | ✅ good but thin (562 words) | Adobe, Template.net, **Zoho Show, Linearity (13 templates)** | **Medium, reachable**; sub-topics (cloud, DevOps, microservices, API) are easier |
| pdf to ppt free | /free-tools/pdf-to-ppt | ✅ good | Adobe (about 13 URLs), Smallpdf, iLovePDF, Foxit | Head term no; long tail ("pdf to editable ppt with AI") yes |
| slidesdone (our name) | home | ✅ | An old, unrelated add-in "SlideDone", a dead Netlify page, "did you mean SlidesAI" | **Must win, and can**: entity signals and listings |

## 3. The plan

### Phase 1: on our own site, about one week of work (I can build it; it needs your approval)

1. **Make our links visible to Google.**
   - The header menus' links go into the page itself, so crawlers can follow them.
   - A "Free template collections" row goes in the footer.
   - Template breadcrumbs become Home › Templates › Free Sales Templates › Territory Map.
   - Each template page gets a "See all free sales templates" link.

   This one structural change helps all 10 template keywords at once.
2. **Use the words people search, on the pages we already have, without making thin new pages.**
   - "Free" goes into the home and /ai-ppt-maker titles, in wording you approve (decision 1).
   - /ai-ppt-maker gets its own questions and answers ("Is there a free AI PPT maker?", "AI slide generator or template?", "Can AI make a PowerPoint from a PDF?"). Today it repeats the home page's five.
   - Headings use "AI slide generator", "AI PowerPoint generator" and "free AI slides".
   - /templates says "free slide templates" and "ppt" in visible text.
3. **A /free-templates hub page.** Today that address is a 404 even though all 10 collections sit under it.
4. **Lighter Morph category pages.** They are 0.8–2.1 MB of HTML each because the whole preview data is sent up front. The fix is the same one that made the template pages fast. The Morph hub is already our second-best page in Search Console.
5. **Template pictures for Google Images and sharing.** Each template already has a cover picture, but every page shares the same generic image.
6. **Deeper copy on the four thin collection pages** (technology, reports, case studies, HR): about 550 words today against 900–1,000 on the strong ones.
7. **Fix a bug.** The news page descriptions break at a decimal point ("1 billion dollars." instead of "2.1 billion dollars."). Every news and blog description uses this code.
8. **Turn the pages we just shipped into keyword targets.**
   - The five redesigned technology templates become sub-topic pages for system design, cloud architecture, API documentation, microservices and DevOps CI/CD presentation templates.
   - The five new sales templates do the same for their own topics.
   - Both rounds went live today.

### Phase 2: outside the site (the part that moves rankings the most; mostly you, and I prepare everything)

1. **Search engines.**
   - Verify Bing Webmaster Tools and submit the sitemap. Bing feeds Copilot and ChatGPT search, and that kind of index doesn't see us yet.
   - In Google Search Console, export the Pages (indexing) report so we know how many of the 222 template pages Google has indexed.
2. **Listings that rank and get quoted, in this order:**
   1. **Product Hunt launch.** A Product Hunt page ranks #1 for "ai ppt maker free no watermark no login".
   2. **G2 and Capterra** in "AI Presentation Tools". These are small categories (about 25–32 products), so a listing is visible, plus 3–5 genuine user reviews.
   3. **There's An AI For That** (it ranks for "free ai slides"), **SourceForge**, and **AlternativeTo** (as an alternative to Gamma, Beautiful.ai, Canva and SlidesAI).
3. **Get into the lists.** Ask the yearly "best AI presentation maker" articles to include us: Zapier, HubSpot, Geekflare, Tech & Learning, CyberLink, Beebom. In India: Masai School, Jaro Education, Analytics Vidhya, IIDE, LatestLY, Free Press Journal, The Hans India.

   Being named in these lists is what makes AI assistants name a tool. Today they name Gamma, Canva, Beautiful.ai, Copilot, Plus AI, Prezi, Visme and SlidesAI.
4. **Short videos on YouTube.**
   - One Morph template in action.
   - "PDF to an editable PPT in one minute".
   - "Edit with AI".

   Video helps the Morph and "how to" searches, and YouTube mentions are the strongest signal for AI answers in published studies.
5. **Our name.**
   - Use "SlidesDone" the same way everywhere.
   - Add Product Hunt and Reddit to our structured-data profile links.
   - Later, add a Wikidata entry.

   Together these separate us from "SlideDone" and "SlidesAI".

### Phase 3: ongoing content (already running)

- **One article a day.** Each one targets a reachable long-tail search, such as "ai ppt maker for students free", "pdf to editable ppt with ai", "how to use morph in powerpoint" or "cloud architecture presentation template", and links to the matching template or tool page.
- **One India-language landing page later**, if you want one. Felo ranks for "ai ppt maker free" with a Hindi page.

## 4. Decisions only you can make

1. **"Free" wording.** The free plan makes and edits decks with AI in the browser, but cannot export (export is paid). Suggested titles: "Free AI Presentation Maker | SlidesDone" and "AI PPT Maker: Make Slides Free with AI". The page text would say plainly that downloading to PowerPoint is on paid plans. Is that acceptable?
2. **Free Morph templates.** "Free morph powerpoint templates" is our best opening (paid marketplaces and spam hold it today), but Morph is Gold/Premium only, so a "free" page would mislead. The options:
   - (a) skip the keyword;
   - (b) make 1–3 Morph templates free as a taster;
   - (c) only add an honest question and answer: "watch every Morph template free; building with them is on Gold and Premium".
3. **The outside steps** (Phase 2): you create the accounts. I can prepare every listing text, screenshot list, launch post, pitch email and video script.
4. **Search Console access.** Today I only see what you export. A read-only access for the audit tool would let me track rankings every week instead of guessing.

## 5. How we will know it works

- Re-export Search Console on **2027-01-09** and then every four weeks. Compare against the 2026-12-07 baseline:
  - impressions and clicks per page;
  - average position for "ai ppt maker", "pdf to ppt free", "morph powerpoint templates", the 10 template keywords and the brand;
  - indexed pages.
- **Realistic targets for a new domain** (judgement, not a promise):
  - the brand: position 1 within weeks once listed;
  - Morph, technology sub-topics, India phrasing: page 1–2 in 2–4 months;
  - the free template categories: page 2 to page 1 in 3–6 months;
  - the head terms ("ai presentation maker", "free presentation templates"): 6–12+ months and only with real outside proof. Until then, the route there is to be *named in the pages that already rank*.
- A page with impressions but no clicks needs a better title or description, not more keywords. Release Notes at position 6.6 with 0 clicks is the current example.
