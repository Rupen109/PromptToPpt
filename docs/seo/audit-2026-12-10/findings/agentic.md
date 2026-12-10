# Agent readiness: https://slidesdone.app (checked 2026-12-10)

## Summary
- Lighthouse Agentic Browsing: **3/3 mobile, 2/3 desktop** (Lighthouse 13.5.0, local run via the guarded script, 2026-12-10). The desktop miss is `llms-txt` "Timed out fetching resource" and is not reproducible: the same file returned 200 in 5 of 5 manual fetches (1.3-2.8 s) and passed on mobile.
- PSI hosted run failed (HTTP 429, shared daily quota, no Google API key). Local run needed Node 25 (`/opt/homebrew/bin`); Node 23.7 crashes parsing Lighthouse locale JSON.
- Agent-UX heuristic (separate from Lighthouse): **100/100, complete**. 1581 AX nodes, 88 interactive, 0 unnamed interactive, 0 inputs without label.
- P0 failures: 0 measured. WAF check: not tested (see below).
- Most limiting factor today: response latency (about 1.0-2.4 s TTFB on a static text file, 3.2 s on home from this machine), which caused the one flaky Lighthouse miss. Everything else is in good shape.

## Lighthouse Agentic Browsing (13.5.0)
| Audit | Mobile | Desktop |
|---|---|---|
| agent-accessibility-tree | pass | pass |
| cumulative-layout-shift | pass (0.003) | pass (0.002) |
| llms-txt | pass | FAIL, fetch timeout (transient) |
| webmcp-form-coverage / registered-tools / schema-validity | N/A | N/A |
| ard-schema | N/A | N/A |
Counted: 3 in both. Paths (options, not goals): llms-txt fail -> pass by a fast, reliable /llms.txt (it is already valid); publishing a valid /.well-known/ai-catalog.json would add one counted audit, only worthwhile if there are agent resources to list (an invalid catalog adds a failure).

## Findings by priority
### P0 (all pass)
- Server rendering: 2008 words without JS, no JS-shell marker.
- robots.txt: 200, 2 groups (`*` plus a combined named group for OAI-SearchBot, ChatGPT-User, GPTBot, Claude-SearchBot, Claude-User, ClaudeBot, PerplexityBot, Perplexity-User, Google-Extended, Applebot-Extended). All allow `/`; private paths blocked (`/api/`, `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/editor/`). No search crawler blocked at root.
- Accessibility tree: axe rules all pass; CLS under 0.1.
- WAF treatment of agent traffic: **not tested**. The `--ua-matrix` option sends requests with AI user-agent tokens and I had no user authorization for it from the orchestrator message. Edge is Caddy (`via: 1.1 Caddy`), no Cloudflare headers seen; Cloudflare Turnstile is loaded only for forms (CSP lists challenges.cloudflare.com). To test, the owner must authorize it; then rerun `agentic_check.py https://slidesdone.app --ua-matrix --json`.

### P1
- (P1, low) Slow responses: llms.txt TTFB 1.0-2.4 s, home about 3.2 s total from this machine (Sydney origin, no CDN, a known trade-off). Agent fetchers and Lighthouse use short timeouts, so this is the likely cause of the desktop llms-txt miss. Fix: cache static files at the edge or serve /llms.txt, /robots.txt, /sitemap.xml from a fast static path; recheck by rerunning `lighthouse_agentic.py --local` for desktop.
- (P1, info) Content-Signal: no line. Optional; needs the owner's training policy. Draft in `fixes/` is not written because that is a business decision (ai-train yes/no).
- (P1, info) Markdown: no `Accept: text/markdown` response, no `Vary: Accept` for it, no `.md` sibling (`/index.md` 404), no rel=alternate. Opportunity, not a defect. No consumer agent is confirmed to request Markdown.
- Pass: user-triggered agent rule (nothing blocked at root; note ChatGPT-User may ignore, Perplexity-User and Google-Agent generally ignore robots.txt, so `/editor/` and `/api/` must stay protected by authentication, which they are behind login), http-404 (real 404, no catch-all 200), llms.txt (200 text/plain, 11,172 bytes; llms-full.txt 200, 12,055 bytes).
- llms.txt format hygiene (community proposal, below the Lighthouse verdict): line 16 has links followed by text without a `:` separator (legal links line); line 45 `## Answers to common questions` is an H2 with no links. Neither affects the Lighthouse pass.

### P2 / P3 (opportunities, not defects)
- WebMCP: none (0 registerTool call sites, 0 forms on the homepage). The product (prompt-to-deck creation) is transactional, so a future imperative tool such as "create a deck from a topic" could fit, with human confirmation for credit-spending actions. Optional; draft standard.
- ai-catalog.json: 404 (N/A in Lighthouse). api-catalog, OAuth metadata, agent-card.json, UCP: all 404, N/A (no such services published).

## Access policy (declared in robots.txt, no Content-Signal)
- Training: GPTBot, ClaudeBot, Google-Extended, Applebot-Extended all **allowed** (CCBot falls under `*`, allowed). Confirm this is deliberate.
- Search: OAI-SearchBot, Claude-SearchBot, PerplexityBot **allowed**; Googlebot and Bingbot via `*`, allowed.
- User-triggered: ChatGPT-User, Claude-User, Perplexity-User **allowed**; Google-Agent via `*`. Only Claude-User is documented to honour robots.txt.

## Standards status notes (vendor matrix last checked 2026-09-23, 78 days old, older than 60, so treat as possibly stale; run `/seo agentic refresh`)
- WebMCP: W3C Community Group draft; WebKit opposes, Mozilla neutral; Chrome origin trial M149-M156 (as of 2026-09-23).
- Content-Signal: Cloudflare CC0 policy; IETF individual draft expired 2026-04-04; a preference, not enforcement; Google does not act on it (2026-09-23).
- ai-catalog.json (ARD 1.0), Web Bot Auth (`draft-ietf-webbotauth-httpsig-protocol-00`): drafts/proposals (2026-09-23).
- llms.txt: community proposal; Lighthouse checks it, Google Search ignores it.
- No ranking, citation or traffic effect is promised by any item above.

## Raw evidence
raw/agentic_check.json, raw/agent_ux.json, raw/lh-local2.json (success), raw/lh.json (PSI 429), raw/lh-local.json (Node 23.7 failure).
