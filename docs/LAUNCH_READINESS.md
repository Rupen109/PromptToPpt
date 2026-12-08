# Launch readiness: what is left before SlidesDone is production ready

Checked on **2026-12-08** against the live site, the AWS account and the code. Focus: a safe, working product. Marketing, blog and SEO are left out on purpose.
This list is the current truth. `PRODUCTION_RELEASE_CHECKLIST.md` is the long history; where the two disagree, this one wins (the old one still says "nothing deployed yet").

Legend: **Verified** = I checked it live or ran it today. **Not verified** = I could not check it (the reason is given). **Owner** = only you can do it.

---

## A. Fix before launch (these can lose users or money)

| # | Item | What I found | Who / how |
|---|---|---|---|
| A1 | **Sign-up e-mails are sent from a Gmail address** | Live `EMAIL_FROM` is `SlidesDone <blackcodes109@gmail.com>` and sign-up requires e-mail verification. Mail "from" gmail.com sent through Brevo fails the sender checks at Gmail and Outlook, so verification and password-reset mails can land in spam or be refused: people cannot finish sign-up. DNS for `slidesdone.app` is ready (SPF with Brevo and Zoho, Brevo DKIM, DMARC). | Owner: in Brevo, add and verify the sender `noreply@slidesdone.app` (or `hello@`). Then I change `EMAIL_FROM` in Parameter Store and redeploy. Test with a Gmail, an Outlook and a Yahoo inbox. |
| A2 | **AI spend limits are not set on the live site** | `AI_BUDGET_USD_HOUR`, `AI_BUDGET_USD_DAY`, `AI_USER_USD_DAY` and `FREE_TOOLS_USD_DAY` are not in Parameter Store, so the defaults apply ($15 an hour, $75 a day). A bot burst or a loop could spend that on your paid Gemini balance. | Me, on your go: set about $3 an hour, $10 a day, $3 per user a day (your own suggestion) and the free-tools cap, then redeploy. Raise them as traffic proves itself. |
| A3 | **Gemini balance and no AI alert** | The AI Studio account is Prepay. At a zero balance every AI call fails and there is no backup (OpenRouter is off, by your choice for now) and no alert. | Owner: keep a buffer of balance, and set a low-balance reminder in Google Cloud billing. Me: add an alert when the provider returns billing or auth errors (the circuit breaker already notices; nothing tells you). |
| A4 | **No monitoring at all** | No CloudWatch alarms, no uptime check, no error tracker. Only the $80 monthly budget alert exists (spent $7 so far). If the site is down at night you find out from a user. | Me: uptime checks on the site, the editor and the API health URL with an e-mail alert; alarms for the server's status checks, disk space and memory; an e-mail when the API logs 5xx bursts. Owner: choose where alerts go (e-mail or phone). |
| A5 | **Backups are thin and a restore has never been practised** | Verified: the database is dumped to S3 every few hours (latest 2026-12-08 06:35, kept 30 days) in the same AWS account. Not there: automatic disk snapshots (only the one manual snapshot from 2026-12-02), the encrypted copy pulled to your Mac (not scheduled), a restore test on the live data. If the account or the disk is lost, the data is lost. | Me: automatic daily disk snapshots, a restore into a scratch database to prove the dumps open. Owner: make the backup key and schedule the Mac pull (`docs/BACKUP_AND_RESTORE.md`). |
| A6 | **Live database may hold test data** | Not verified: my check of the live database was blocked, so I could not count test users, `@example.com` accounts or test payments. You saw three "Live smoke test message" tickets on the Support page. | Owner: delete those tickets. Tell me to run a read-only count on the live database and I will list anything that is not a real person. |
| A7 | **One real payment, end to end, in India and abroad** | Not verified (needs real money and your cards). | Owner: (1) a small real payment in rupees: subscribe, credits arrive, cancel, refund, access ends. (2) a real top-up and its refund. (3) one purchase from outside India (VPN or a friend abroad) with a dollar price. |
| A8 | **Razorpay webhook and UPI AutoPay** | Not verified (needs your Razorpay dashboard). The live webhook must send `order.paid`, `payment.captured`, `refund.processed`, `payment.dispute.created` and the subscription events, or top-ups, refunds and chargebacks will not update accounts. UPI AutoPay still has to be requested. | Owner: tick the events and send me a screenshot of the webhook page. |
| A9 | **Zoho mailbox plan** | From my notes: the Zoho trial must be moved to the free plan before **2026-12-19** or incoming mail to `support@` may stop. | Owner: do it this week. |
| A10 | **Google and Microsoft sign-in** | Google sign-up from a blog link has never been tried with a real account. Check that the Google consent screen is **published** (in "Testing" mode only listed people can sign in). Microsoft sign-in is built but switched off in the deploy (`NEXT_PUBLIC_MICROSOFT_AUTH=false`). | Owner: sign up once with a real Google account on the live site; decide whether Microsoft goes on or stays off (then I hide or show the button). |

## B. Should be done before you announce

| # | Item | Notes |
|---|---|---|
| B1 | Site translation warm-up | Run `e2e/warm-translations.mjs` against the live site once so the first visitor in each of the 13 languages is fast. A small Gemini cost. I did not check whether it was done. |
| B2 | Pictures: Unsplash production access | The key is the demo tier (50 requests an hour). Pexels is dropped (no new API keys). **Built 2026-12-08, local, not deployed yet:** every Unsplash photo now shows "Photo by <photographer, linked to the profile> on Unsplash" (editor, present mode, share links), and Unsplash photos added from the Media library or by the assistant are hotlinked instead of copied. Application text and screenshots: `docs/unsplash-application/`. Next: deploy, check one photo on the live site, apply, then set `UNSPLASH_HOURLY_LIMIT=1000`. |
| B3 | Prices before 2027-01-01 | Gemini Flash doubles in price on 2027-01-01. Re-measure margins and re-price credits and plans before then (see `docs/MARGIN_POLICY.md`). |
| B4 | One server, no CDN, no firewall | The live site is one EC2 server behind Caddy. Putting Cloudflare in front (free CDN for the template pictures, bot and DDoS protection, rate rules) is the best next safety step. It touches DNS (the mail records must move with it), so plan it carefully. Say if you want it. |
| B5 | Third-party penetration test | Not done. Our own attack scripts and a clean dependency audit (today: 0 known vulnerabilities) are not a substitute. A paid tester, or at least the owner's go to run `attack-routes.ts` and `attack-auth.sh` against a copy of the live setup. |
| B6 | Real-device checks | The landing page, free tools, editor and sign-up on a real iPhone and an Android phone; export files in Keynote and Google Slides (PowerPoint is checked). |
| B7 | Rollback and restore plans | Written steps for "the last deploy is bad" and "the server is gone", tried once. |
| B8 | Free-tool forms | The bot check (Turnstile) protects sign-up and repeated sign-in failures only. The free tools rely on per-visitor limits and the daily cap (set it explicitly, see A2). |
| B9 | AI limits per model (`AI_LIMITS`) | Not set. It only matters once the OpenRouter backup is on. |

## C. Verified OK today

- **Site is up:** website, editor and API health all answer 200; `www` redirects to the main address; plain `http` redirects to `https`.
- **Security headers:** HSTS with preload, a content-security policy, no framing, no content sniffing, strict referrer and permissions policies.
- **Real payments are on:** Razorpay keys are live (`rzp_live_`), `APP_ENV=production`, international payments on, sign-up open to everyone.
- **India pricing works:** the live API returns rupee prices for an Indian visitor.
- **Bot check on sign-up:** Turnstile is on the live sign-up page.
- **Latest release is live:** the new templates and your featured order show on the live site.
- **AI:** Google AI Studio with the **paid** key, `IS_QA=false` (the API refuses to start in production with a free key).
- **E-mail DNS:** SPF (Zoho and Brevo), Brevo DKIM and DMARC (`p=none`, reports to your Gmail) are in place; Zoho receives mail.
- **Search basics:** `robots.txt` and a 281-address sitemap are live.
- **Legal:** the release check passes (no owner field left as TODO); refund and privacy pages are live.
- **Code health:** typecheck, lint (0 errors) and build pass; whole-repo tests pass (theme 1,970, API 1,988, editor 911, UI 178); dependency audit finds nothing.
- **AWS:** the account is on the **Paid plan** (about $120 credit left), an $80 monthly budget alert exists.
- **Backups run:** database dumps to S3 several times a day.

## D. Later (not launch blockers)

OpenRouter backup (your choice: later; needs a funded key and the switch in `infra/compose/render-env.sh`), tightening DMARC from `none` to `quarantine` after a few weeks of clean reports, comments on view-only share links, private Google Docs as sources, the three templates that wait for your screenshots (ad brief, green marketing, study guide), and all marketing and blog work.

## Suggested order

1. This week, owner: A1 sender, A9 Zoho, A8 webhook events, A10 Google test, A6 delete the test tickets.
2. Me, with your go: A2 spend limits and A1 `EMAIL_FROM` in one deploy, then A4 monitoring and A5 snapshots and a restore test.
3. Owner: A7 the real payments, A3 balance buffer.
4. Then B1 to B8, with B4 (Cloudflare) decided before you announce.
