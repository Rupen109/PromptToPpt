# Charts the request asks for: real figures, never a silent drop (2026-12-19)

**The bug (owner, 2026-12-19).** "Create a concise presentation on Zomato's (Eternal Ltd.) latest financial year revenue, profit and loss breakdown, and Blinkit growth with clear charts" built a deck with no charts and no explanation.

**Cause.** The generator never looked figures up. It only uses figures that are in the request or the attached sources, and `generation/policy.ts` turns chart and figure-card slides into text slides when no figures are there. That rule is right (no made-up numbers), but it ran silently. Even with figures in hand, the model could still pick text layouts.

## Owner decisions

- A free lookup runs **automatically on every plan, Starter included**: Wikipedia, including the facts box ("infobox") at the top of an article, where company revenue and profit are listed.
- If the free lookup does not have the figures, **Gold and Premium are asked**: "a deep web search can look for them; it costs 60 credits". The search runs only if they say yes.
- **Pro, Starter, or anyone who says no** gets an honest note on what is missing and how to add it.
- Every figure on a chart comes from a real source that is named on the slide. Nothing is invented, and nothing is dropped silently.

## How it works

### Create screen (home page and editor prompt box)

1. The analysis step marks whether the request asks for charts: `analysis.figures = { charts: true, about: [...], subjects: [...] }`.
2. The editor calls `POST /generation/figures` (`generation/figures.ts`, `findFigures`):
   - It reads the person's attached sources and the Wikipedia article (facts box plus intro) of each subject, at most 3.
   - It makes one fast model call (`figures_check`) that copies figures out with their exact quote.
   - Code keeps a figure only when its quote is in that text, word for word, and its number is in the quote (`verifyFigures`).
3. The **Figures for your charts** panel (`components/FiguresPanel.tsx`) shows what was found and where, and what was not found.
   - Gold and Premium also see a **Search the web for the rest (60 credits)** button. It runs only on their click.
   - Everyone else sees how to attach or paste the missing figures.
4. The build gets the found figure sets.
   - The server checks each quote again against the sources it loads itself (`recheckFigures`); nothing from the browser is trusted.
   - Code then puts the sets on slides (`placeFigures`):
     - two or more figures in one unit become a bar chart;
     - figures in different units become figure cards;
     - a single figure becomes a big number.
   - Each set goes on the content slide whose title shares its topic words. If no slide is about it, a new slide is added before the closing one, so no other slide is lost.
   - A slide that already shows all the figures is left as it is.
   - The source is on the slide and in the speaker notes.
5. When the deck opens, it says where each set is ("The figures for … are on slide N, with their source"). For what could not be charted, it says "No chart for …: no published figures were found … Attach a file or paste the figures to add it."

### Edit with AI ("add a chart of …")

`assistant/capabilities/visual.ts`, route hook `figureLookup` in `routes/presentations.ts`:

1. The assistant first looks in the person's own message, slides, sources and attached files, as before.
2. If those do not hold the figures, and the person did not point at their own data, it reads Wikipedia (free). The same checked reader copies the figures, and the chart is made. The reply says "they come from Wikipedia (…), free".
3. If Wikipedia does not have them either:
   - **Gold and Premium** get a question naming the price, with two buttons: *Search the web (60 credits)* and *No, leave it*.
   - The yes button sends the task back as a confirmation. The web search runs only on that confirmation; a `web` flag from the model's own reading is ignored.
   - The search is charged on its own reference (`web_research`). It is given back if the request then fails or runs out of time.
   - If it finds nothing, the reply says so, and says what the search cost.
4. **Pro and Starter** get: "…not in your slides, your sources or on Wikipedia, and I never make up figures. Type the figures, or attach the file or link…"

## QA flows

| ID | Flow | Must be true | Proof |
|---|---|---|---|
| U1 | A figure the source does not say (changed number, other source, invented quote) | dropped | figures.test.ts |
| U2 | The browser sends changed figures with the build | the server drops them (quote not in its own copy of the source) | figures.test.ts recheck |
| U3 | Placement | chart / cards / big number; title kept; source on the slide and in the notes; never the cover or closing; a new slide instead of overwriting an unrelated one; two sets never on one slide; an existing figure slide kept | figures.test.ts |
| U4 | The facts box is read | key facts first, nested tables handled | wikipedia.test.ts |
| U5 | Edit with AI: Wikipedia found / not found on Gold (asked) / not found on Pro (told) / web only on the confirmation / web found nothing / person pointed at their own data (no lookup) | as described | visual.test.ts (6 tests) |
| F1 | Gold, the owner's exact prompt, create screen | panel shows ₹20,243 cr, ₹697 cr / ₹527 cr, ₹5,206 cr with Eternal Limited and Blinkit named; the deck has them on slides with the source; the deck says where | suite 164 (real AI) |
| F2 | Starter | the free lookup works; no web search offered | suite 164 |
| F3 | Pro, figures nobody published | panel says not found and how to add them; no web button; the deck says the chart is left out; no figure appears from nowhere | suite 164 (real AI) |
| F4 | Gold, figures nobody published | the web button shows the price; nothing is charged before the click; the click charges 60 once | suite 164 (real AI) |
| F5 | Edit with AI, Gold: a chart of Eternal's revenue and profit | made from Wikipedia, said in the reply, not charged as a web search | suite 164 (real AI) |
| F6 | Edit with AI, Gold, figures nobody published | asked with the price; a yes and a no button; nothing charged yet | suite 164 (real AI) |
| F7 | Gold says yes | the web search runs once (60 credits), its result or its "found nothing" is said, nothing invented | suite 164 (real AI) |
| F8 | Edit with AI, Pro, figures nobody published | told plainly; no chart; no web search | suite 164 (real AI) |

### Results (2026-12-19 / 20, local, free Gemini keys)

- **Suite 164:** F1, F2, F3, F5, F6, F8 and F9 pass with the real model, in a real browser.
  - **F4 and F7 (the web search itself) could not run:** the free keys' search allowance was used up. The app charged nothing and said "Web search is busy or unavailable. You were not charged", which is the right behaviour.
  - The paid web-search path is proven by route tests with a mocked search (ask-research.test.ts): Gold is asked first, a yes charges exactly 60 credits once, a failed search is refunded, and Pro never searches, even with a forged confirmation. The live check on the paid key (2026-12-20) confirmed it: the search runs only on the click and charges 60 once. It also found two faults in what the person is told, fixed below.
- **Neighbouring suites, rerun after the fixes below:** 02-auth 12/13, 03-create 18/18, 123 6/6, 124 42/42, 154 11/11.
  - The one 02-auth miss is the local setup, not the code: the QA settings turn off email confirmation, so the "Check your email" screen cannot appear.
  - Earlier misses were the free keys being busy (503, "taking too long"), Google's "high demand" fallbacks making a deck take over 4 minutes, and a website dev server stuck in a reload loop (restarted).
- **Unit tests:** whole repo green (API 2,459, theme 2,539, editor 967 and the rest). `pnpm prepush`: SAFE TO PUSH.
- **Phone (390 px):** the figures panel fits with no sideways scrolling.

## Found and fixed during QA

| Found | Fixed |
|---|---|
| The finished deck said nothing about its charts: the attachments step rewrites the deck's note list and wiped the chart notes | the chart notes live in their own field (`report.figureNotes`); the job view adds them |
| A set of figures was put on an unrelated slide because a label word matched ("Blinkit revenue" on the company's revenue slide) | slides are matched on the topic's own words, without filler words; no match → a new slide |
| **A Pro deck about a small company drew a chart of made-up monthly sales** (120, 135, 150…). The quality gate read only words, and a chart's values are numbers, so it never saw them. "2025" in the request also counted as "the person gave figures", which unlocked chart slides | the gate checks data slides strictly, number fields included (`figuresNotInSources`). A data slide with figures nobody gave becomes a plain slide in words. A year or period ("2025", "FY25", "Q3") no longer counts as a figure (`hasNumbers`) |
| Edit with AI: "…net income for 2025" was read as "the figures are in the message", so Wikipedia was never looked at | code decides: the message counts as the person's figures only when it holds a real figure (not a year or period) |
| Picking a length while the lookup was still running could start the build before the found figures were recorded | the figures are recorded the moment the lookup ends (a ref, not the next render); a changed request never takes the old request's figures |
| The URL-to-PPT free tool would have shown the Wikipedia facts box as slide points (shared reader) | the facts box is read only for research and chart lookups, not for that tool |
| Neighbouring suite 124 G4 (2026-12-20): "our revenue was 120 in 2023 and 150 in 2024, show it as a bar chart" drew 245, 290 from the deck's own chart of the same years. Code cannot lay "120 in 2023" out as a table, so the chooser was offered only the deck's tables | figures typed in the message are what the person points at, like an attached file: they are read from the message before choosing, and the deck's tables are not offered next to them (`visual.ts`, `messageText`) |
| Suite 124 J3: "make it blue and purple and highlight the highest bar" read as two edits lost colours. The highlight colour was refused because no bar was highlighted *yet* (the highlight came in the second edit), and "series 2 purple" was refused on a one-series chart | the highlight colour is set in either order, and the reply says plainly if no bar is highlighted yet. On a one-series bar chart "colour 2" is the highlight colour. A bare number names a series by position (`element-ops.ts`) |
| **Live check 2026-12-20 (Gold test account, paid key):** the web search worked. It ran only on the click, charged 60 once, and found Blue Tokai's revenue FY22–FY25 (₹75 / 127 / 216 / 325 crore). The deck charted it from the web source. But the panel still said "Not found" and the deck said "No chart for …". The web brief is markdown (`**₹75 crore**`), and the figure check needed the model's quote word for word, marks included | the quote check ignores formatting marks (`*`, `#`, backticks, edge underscores, `[1]` citation marks) on both sides; the words and numbers must still match exactly (`figures.ts` `squash`). With the exact live brief and the real model, all four figures are found |
| Live check, Edit with AI: the free Wikipedia chart was right (₹20,243 / 697 / 527 crore), but the reply named an unrelated second article ("GameStop (Wikipedia)") and kept a stale "Not included: … the documents contain data for Blue Tokai" | the reply names only the pages the figures were read from, and the deck documents' "not included" is dropped once the lookup supplies the figures (`visual.ts` `lookUp`) |
| Suite 154 B4 (not charts, found in the same round): "match the brand of stripe.com" sometimes came without the site's logo, because the reading turned the logo off on its own | "match / follow / copy the brand of …" with no part named is the whole brand, as "apply my brand" already was (`brandParts`) |

On the free test keys a web search can be refused for a minute when the keys are busy. The app then charges nothing and says so; suite 164 retries once after that minute.

## Known limits

- **Growth needs more than one year.** Wikipedia's facts box usually gives one year. "Blinkit growth" is shown as Blinkit's FY25 revenue, with the year on the slide, not as a trend. A trend needs the person's figures or the web search.
- **Morph decks have no chart slides.** A Morph deck that asks for charts says so when it opens, and the figures can be added with Edit with AI.
- **The web search costs 60 credits even when it finds nothing.** The search work was done, and the person agreed to the price first. This is said in the reply.
