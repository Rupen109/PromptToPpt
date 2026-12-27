# Plan: use SlidesDone from ChatGPT and Claude

Status: **approved by the owner on 24 December 2026. Steps 0 to 5 and the preview card are built and tested on this computer (section 6), not committed and not live. How it works now, switching on and the listing text: `docs/CONNECTOR.md` on branch `mcp-connector`.**
Outside rules were read on Anthropic's, OpenAI's, the MCP specification's and Better Auth's own pages on 24 Dec 2026 (section 10).

## 1. What the person gets

In Claude or ChatGPT they connect SlidesDone once, sign in, and then say: "Make a 10-slide deck from this chat, in a clean corporate design."

1. Their assistant writes the words, because it already knows the conversation.
2. SlidesDone picks the layouts, applies the design, checks every slide and saves the deck in their account.
3. They get a link that opens the deck in our editor. On a paid plan they can also get the PowerPoint file.

We make no AI call for the writing, so a deck made this way costs us almost nothing in AI. (Free photo search and the server itself remain.)

## 2. Decisions for the owner

**Agreed by the owner on 24 December 2026: all three, as recommended.**

| # | Question | My recommendation | Why |
|---|---|---|---|
| 1 | Do these decks use credits? | **No credits, but they count in the plan's monthly decks and slide limits** | Our credits pay for AI, and here the person's own AI does the work. The deck limit still protects the plans |
| 2 | What does a free (Starter) user get? | **The same as on the website**: make it, open it, edit it; the PowerPoint download stays paid | No second set of rules, and no way round the plans |
| 3 | Which first? | **Claude, then ChatGPT** | Any Claude user, including Free (one connector), can add ours by its address before any listing. ChatGPT's review is stricter |

**The important limit:** OpenAI's rules say an app may not sell digital subscriptions or credits, show plans, or promote upgrades inside ChatGPT. When a feature needs a paid plan we may only say so and link to an information page. This channel therefore brings sign-ups; the selling happens on our own site.

## 3. The tools (version 1; now 13, see `docs/CONNECTOR.md`)

Seven small tools. Both directories want clear, separate read and write tools, each labelled honestly.

| Tool | What it does | Changes something? | Our AI cost |
|---|---|---|---|
| `find_designs` | Designs that fit a topic, light or dark | No | None |
| `list_presentations` | The person's decks: name, date, slides | No | None |
| `get_presentation` | The words of one deck, slide by slide | No | None |
| `create_presentation` | Title, design and written slides become a saved deck | Adds a deck | None |
| `update_slides` | Replace, add or reorder slides in one deck; the earlier version stays in history | Yes | None |
| `change_design` | Another design for a whole deck, words kept | Yes | None |
| `download_presentation` | A short-lived PowerPoint link, if the plan allows it | No | None |

**Left out on purpose:** deleting decks, sharing and inviting (hard to undo, or they send things to other people), our own AI writing and Edit with AI (they spend credits without the person seeing the price), AI pictures, and prices.

## 4. How it is built

```
Claude / ChatGPT ──HTTPS──> /mcp  (new, thin)
                              │  1. who is it?      Better Auth access token -> user
                              │  2. is it allowed?  flag, rate limit, plan
                              │  3. read the input  one strict schema per tool
                              ▼
                      deck services (shared)
                              ▲
Website and editor ──────> existing routes
```

**One rule keeps this clean: the MCP layer holds no business logic.** Plan limits, checks and saving live in shared services that the website's routes use too.

| Part | Today | Change |
|---|---|---|
| Save a new deck with all limits | `decks/create.ts` `insertDeck` | Reuse as it is |
| Words into slides | `composeSlide`, `sanitizeContent`, validation | Reuse; one new service `decks/from-content.ts` joins them |
| List, read and save a version | Inside `routes/presentations.ts` | Move into `decks/`; the routes then call it |
| PowerPoint file | Inside `routes/exports.ts` | Move into `export/export-deck.ts`; the route then calls it |
| Sign-in | Better Auth 1.7.25, browser cookies | Update to 1.7.31; add its official `mcp` and `cimd` plugins |
| Protocol | None | Official `@modelcontextprotocol/server` 2.x |

New code: `services/api/src/mcp/` (server, one file per tool, input schemas) and two web pages: "Connect to Claude/ChatGPT?" consent, and "Connected apps" in the account, with Disconnect.

**Slide input.** The assistant gets about 14 everyday layouts (title, bullets, comparison, table, chart, timeline, process, quote, big number, team and so on), not all of ours: a shorter list is followed better. The server turns it into our own slide format and checks it again. An invalid slide returns the slide number and the reason, so the assistant can correct it; nothing half-made is saved.

**Same request twice.** Assistants retry. The same words sent again return the same deck instead of a second one.

## 5. Sign-in and safety

- OAuth 2.1 with PKCE (S256), as both products require. We never see a Claude or ChatGPT password, and they never see ours.
- Two permissions, shown on the consent page: "see your presentations" and "create and change presentations".
- Access tokens last 15 minutes, refresh tokens rotate. Better Auth has no ready-made "disconnect" for people, so we build it: it revokes the refresh tokens and is checked on every call, so it works at once.
- A token works only at `/mcp`, never on the website's routes; a website cookie never works at `/mcp`.
- Every deck is looked up by its owner. Another person's deck id answers "not found".
- Words from the assistant are treated as untrusted text: strict schemas, size limits, no web addresses fetched in version 1.
- PowerPoint links are signed, for one deck, and expire after 15 minutes.
- Limits per person, starting at 60 reads and 10 creates a minute, plus the plan's own limits.
- Logs hold the tool, result and time, never the slides' words.
- Client registration: the current method (CIMD) first. The older open method (DCR) stays off, because it lets anyone register a client with any name and logo. We turn it on only if a real client needs it, with limits.
- **Figures:** we cannot see the conversation, so we cannot prove a number came from the person. The tool tells the assistant to use only figures the person gave, and the reply asks the person to check them.

## 6. Work, in order

| Step | What | Done when |
|---|---|---|
| 0. Proof | Sign-in plus `list_presentations` on a test address, connected from a real Claude account | Claude lists my test decks; an unsigned call is refused |
| 1. Shared services | Move list, read, save and export out of the routes | Existing tests pass unchanged |
| 2. Create | `find_designs`, `create_presentation`, `download_presentation` | A deck made in Claude opens in the editor and in real PowerPoint |
| 3. Change | `get_presentation`, `update_slides`, `change_design` | Each change is one version that can be restored |
| 4. Account | Consent page, Connected apps, Disconnect; privacy policy text | Disconnect stops the very next call |
| 5. Claude | Help page "Use SlidesDone in Claude", then the directory submission | Live by address; submission sent |
| 6. ChatGPT | Domain check, test cases, video, submission | Submission sent |
| 7. Later | Slide preview card inside the chat; public API on the same services | Decided from real use |

**Step 0, result (24 December 2026):** works on this computer with the real Claude Code client: it found our sign-in by itself, a person logged in on our normal page and pressed Allow, and Claude listed that person's two decks and nobody else's. An unsigned call gets 401. Code: branch `mcp-connector`, `services/api/src/connector`. Still to try: claude.ai itself, which needs a public https address (planned on the live site behind the switch, for one account only).

**Steps 1 and 2, result (24 December 2026):** built on branch `mcp-connector`, together with `get_presentation` from step 3. Five tools work: list, read, find a design, create, download. A real Claude client made three decks from plain requests (one in Hindi): right figures, fitting designs and photos, PowerPoint file downloaded, no credits and no AI call of ours. Changes from the plan:
- **Same request twice:** the words themselves are the request's identity (a hash), not an id the assistant has to remember.
- **Kind of deck:** the assistant names the category (pitch, education, ...). Guessing it from words chose badly.
- **Too many words:** never cut by us. The slide is named and the assistant shortens it; nothing is saved until then.
- **Download link:** also stops working when the person disconnects or their plan ends.

**Steps 3 and 4, result (24 December 2026):** `update_slides`, `change_design`, the Connected apps page and Disconnect are built.
- **One copy of the redraw code:** it moved out of the editor into the package `packages/deck-edit`. The editor and the connector both use it.
- **One copy of saving:** `services/api/src/decks/save.ts`. A change by an app is always its own version, shown in Version history as "Changed by a connected app", and can be restored. A deck open in the editor shows the change at once.
- **Tested:** 2,577 API tests and 993 editor tests pass. A real Claude client corrected a slide, added one, moved one and changed a design, right the first time. After Disconnect the very next call was refused.
- **Fault found in the live product on the way:** a cover, quote or closing photo lost its photographer's credit when the words or the design changed. Unsplash requires that credit. Fixed in the shared code; it reaches the site with the next push.
- **Real PowerPoint:** both Claude-made decks opened with every slide and no repair.

**Merge note:** the main folder's uncommitted `apps/editor/src/editor/commands.ts` merges without conflicts, but its new `blanks` step needs `addSlideAt` and `matchDeckBackground` added to the import from `@prompttoppt/deck-edit`.

**Step 5 and the preview card, result (24 December 2026):** six more tools (show, brand kits, copy, share, stop sharing, and drawing for the card), a card that shows the slides in the chat, PDF, the help page `/claude`, the privacy text on the privacy page (the owner left the wording to me), counts for the owner's dashboard, and clearing of old keys.
- **Sharing was first left out, now in:** view-only links, as rivals have. Deleting stays out.
- **Fault found and fixed:** the reading tool cut speaker notes at 400 characters, so a rewrite could lose the rest.
- **Tested:** all API, editor and theme tests, a real Claude client with three new requests, the card in a strict frame, the MCP Inspector.

**Still open:** claude.ai itself and the card inside it (needs the public site, so a push), the reviewer account, the submission (paid Claude account).

### Privacy policy text, first draft (the final text is on the privacy page)

Section 2, new item:
> **Apps you connect.** If you connect an app such as Claude or ChatGPT, we store which app it is, what you allowed it to do and when, and the keys that let it act for you. We also log which action it asked for, whether it worked and how long it took, but not the words of your slides.

Section 5, new paragraph under the table:
> **Apps you connect yourself.** An app you connect can see your list of presentations and their words, and, if you allowed it, create and change presentations and get download links your plan includes. We send it only what it asks for while it is connected. What it does with that is covered by its own terms and privacy policy, not ours. You can disconnect it at any time under Connected apps; its access ends at once. Presentations it made stay in your account.

Step 0 comes first because it holds the largest unknown: Better Auth's plugin inside our Hono server, with sign-in on one sub-domain and the site on another. If it does not work, we learn that before touching anything else.

It ships behind a new flag, `mcp_connector`, off by default, so it can be switched off at once without a deploy.

## 7. Tests

- **Free, on every run:** each tool's input and output, plan limits, another person's deck, retries, expired and wrong-audience tokens, disconnect, oversized input, labels on every tool.
- **Whole flow in a browser:** sign-in, consent, create, open in the editor, disconnect.
- **Real assistants:** about 30 prompts typed in Claude and ChatGPT. This uses the person's own Claude or ChatGPT plan, not our Gemini keys.
- **Real PowerPoint** opens five of the made decks without a repair message.

## 8. What only the owner can do

- A paid Claude account to submit to Anthropic's directory (Free cannot submit; adding a connector by address works without one).
- An OpenAI Platform account with **verified identity**, individual or business. Individual should fit, as there is no company; confirm on the dashboard.
- Approve the privacy policy text and the listing words. No prices or offers are allowed in them.
- Approve the push, as always.

We also need a review account with sample decks and no email or SMS code at sign-in. We already made one for Razorpay; this one is separate.

## 9. Risks

| Risk | What we do |
|---|---|
| Review takes long or is refused. No review time was found, so none is promised | Claude works by address before any listing |
| Few people connect | Steps 0-2 are the smallest useful product; decide on the rest from use |
| ChatGPT access by plan is unclear: sources disagree on which plans can add an unlisted app | Do not promise it; check on real accounts in step 6 |
| Free decks grow our storage | Monthly deck limit and the existing cap of 500 decks an account |
| The protocol changes | Official packages; the MCP layer stays thin |
| Assistants write too much text on a slide | Limits per layout, clear correction messages, our quality checks |

**How we judge it, 60 days after launch:** accounts connected, decks made, sign-ups that came from here (`signupSource`), and how many of them became paying.

## 10. Sources (read 24 December 2026)

- Claude: [custom connectors](https://support.claude.com/en/articles/11175166), [building](https://claude.com/docs/connectors/building), [authentication](https://claude.com/docs/connectors/building/authentication.md), [review criteria](https://claude.com/docs/connectors/building/review-criteria.md), [publishing](https://claude.com/docs/directory/publish.md), [directory policy](https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy)
- OpenAI: [guidelines](https://developers.openai.com/apps-sdk/app-submission-guidelines), [sign-in](https://developers.openai.com/apps-sdk/build/auth), [submission](https://developers.openai.com/apps-sdk/deploy/submission), [review](https://developers.openai.com/plugins/deploy/app-review.md)
- [MCP authorization](https://modelcontextprotocol.io/specification/latest/basic/authorization); Better Auth [MCP](https://better-auth.com/docs/plugins/mcp), [CIMD](https://better-auth.com/docs/plugins/cimd); [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk); package versions from npm

Not verified: ChatGPT's time and size limits, which ChatGPT plans can use unlisted apps, and both review times.
