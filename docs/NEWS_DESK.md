# The daily news desk

One trending tech item is posted on `/trending` every day, picked by what people are actually covering, discussing and searching for, and written fresh in our own words. Code: `services/api/src/news/`. Added 2026-12-09.

## What it does, in order
1. **Reads the sources** (`news/sources.ts`): TechCrunch and The Hindu technology RSS feeds. Only the headline, the feed's two-line excerpt and the preview picture are used. Add or drop a source in that one list.
2. **Keeps what is eligible:** published in the last **12 hours** (owner's choice, 2026-12-09; only when NOTHING qualifies inside 12 hours, e.g. a quiet India morning, the window opens once to 24 hours so the day is not left without a post; the run log says `widened`), not an advert or shopping list, an excerpt of at least 60 characters (below that there is too little to write from without guessing), not posted before (by address), not the same story as one posted in the last 7 days.
3. **Looks up the best 12** (free, no key):
   - **Google News search:** how many different outlets covered it in the last two days (the main signal: 35 points, log scale, 50 outlets is full marks).
   - **Hacker News** (Algolia): points and comments on that address (15 points).
   - **Google Trends** top searches today, US and India (5 points when the headline matches one).
   - **Fit for our readers** (20): IT and engineering teams, business analysts, sales leaders, CTOs and CEOs (`audienceFit` in `rank.ts`: AI, cloud, security, software and platforms, chips, data, startups and funding, regulation and big company moves score; a plain gadget launch with no business angle scores nothing). Owner's goal, 2026-12-09: these are the people to convert to paid users.
   - Freshness (20: full for 4 hours, fading to zero at 12) and being the lead story of its own feed (5). Total 100. Every part is written in the run log.
4. **Writes it** (`news/write.ts`, `fast` route, a few cents at most a month). A reader gets more than three sentences (owner's request, 2026-12-09), in parts: the **summary** (what happened, who reported it), **The key points** (3-4 bullets restating the feed's own facts), **Background** (2-3 paragraphs of general knowledge that teach something: what the technology, product or company is and how it works), **Why it matters**, and **Words to know** (1-3 terms explained). The feed only gives about two lines of facts, so the length comes from the background, never from invented detail or from copying the publisher's article (the full article text is never fetched). Rules asked of the model and **checked in code**: no copied run of more than five words anywhere, a different headline from the original, **no number or link that the story does not contain, background included** (background must carry no figures of its own), the publisher is named, the background is long enough to teach. Then a **second AI call checks it**: every claim of the report against the feed text, and the background/terms for anything about this event that the feed does not say, any figure, date, quote or ranking, anything wrong or doubtful, and speculation. Any problem, or a checker that cannot answer, means nothing is posted from that story and the next best is tried (up to 6).
5. **Preview** (`news/unfurl.ts`): the picture named in the feed, else the story page's `og:image`; only from the publisher's own picture host; **linked, never copied**, credited ("Image: TechCrunch"), shown without a referrer. A YouTube video the page names **plays on our own page** (a poster with a play button; the privacy-friendly player loads only after a click) and, if the story has no picture, its thumbnail is the poster.

**No link out (owner's decision, 2026-12-09):** the news is read on our pages. Nothing links to the publisher: no "Read the original", no "Source" link, no link in the feed, and the publisher's address is not even part of the public API (`sourceUrl` stays in the owner dashboard, where it also stops the same story being posted twice). The publisher is still named in plain text ("Reported by TechCrunch", the image credit).
6. **Publishes** as a normal `news` post (trending strip, RSS, sitemap, JSON-LD `NewsArticle`), refreshes the website, and **e-mails the owner** what was chosen, its score and how to take it down.

## From reader to customer
Every news page ends with **"Brief your team on this in minutes"**: one click turns the story (our own summary, not the publisher's text) into a briefing-deck prompt, stored as a draft on our server and opened in the editor (`BriefCta`, the same path as the home page's prompt box), which is where sign-up and the paid plans start. The writing is aimed at working professionals (IT and engineering, analysts, sales, CTOs, CEOs): clear, precise, jargon explained. The "why it matters" line stays on the story and never tailors it to presentations (the checker refused that as unsupported).

## When
Every 10 minutes the API checks; from **8:00 am India time (02:30 UTC)** (it was 10:00 until 2026-12-10) the day's item is posted if none exists. A server that starts later in the day posts it at once. `news_run` has one row per India day (unique): a restart, a second server or a double click can never post twice. A failed day is retried after 30 minutes, at most 3 times, then the owner is e-mailed. On in production (`NEWS_DESK`, default true there, false in development and tests).

## Owner controls
- **Take it down or edit it:** Dashboard → Content → News (it is an ordinary post).
- **Post now / post a different one:** `POST /api/v1/admin/news/run` (`{"replace": true}` takes today's down first). The last 14 runs with every candidate's score parts and any draft the checker refused: `GET /api/v1/admin/news/runs`.
- **Stop it:** set `NEWS_DESK=false` in the settings and redeploy.

## Limits to know (said plainly)
- **The news facts are only what the feed says** (about two lines); the rest of the page is general background written from the AI's own knowledge, which the checker screens but cannot fully guarantee. The checker lowers the risk of a wrong claim, it does not remove it: read the e-mail each day for the first weeks.
- **Hacker News and Google's top searches rarely match tech stories**, so in practice the ranking is mostly "how many outlets cover it" plus freshness. There is no way to see Google search volume for one headline without a paid tool.
- **Publisher terms are not checked by code.** Using a feed for discovery, writing our own short summary with credit and a link, and linking (not copying) the preview picture is the usual minimum, but TechCrunch's and The Hindu's own terms may restrict commercial use of their feeds or pictures. Read both before relying on this, and drop a source in `sources.ts` if its terms say no.
- **No AI pictures** (owner rule): a story with no preview just has no picture.

## Tests
`services/api/src/news/news.test.ts` (feed reading, scoring, the writing checks, previews, the whole run against the test database, one post a day, retries, source down, CSP in step). The real run was also tried locally against the live feeds and the real model.
