# Launch readiness: what is left before SlidesDone is production ready

Checked on **2026-12-08** against the live site, the AWS account and the code. Focus: a safe, working product. Marketing, blog and SEO are left out on purpose.
This list is the current truth. `PRODUCTION_RELEASE_CHECKLIST.md` is the long history; where the two disagree, this one wins (the old one still says "nothing deployed yet").

Legend: **Verified** = I checked it live or ran it today. **Not verified** = I could not check it (the reason is given). **Owner** = only you can do it.

---

## A. Fix before launch (these can lose users or money)

| # | Item | What I found | Who / how |
|---|---|---|---|
| A1 | Sign-up e-mails sender | **DONE 2026-12-09.** Brevo has `noreply@slidesdone.app` and `hello@slidesdone.app` Verified (DKIM, DMARC green); Zoho aliases receive replies. Live `EMAIL_FROM` is `SlidesDone <noreply@slidesdone.app>` (deployed, checked inside the API container). Proof: a password-reset mail and a welcome mail sent from the live system reached the **Inbox** of two Gmail accounts ("Important", signed-by slidesdone.app). Headers of a mail to the owner's company Outlook (Microsoft 365): SPF, DKIM, DMARC and compauth all pass, Microsoft spam score SCL 1, yet that mailbox filed it in Junk: a mailbox/tenant rule of that company address (new sender, never seen), not a fault of ours. Built with it: sign-up again with an unconfirmed address re-sends the confirmation, a resend button (check-your-email screen and log-in page; 3 an hour per mailbox, 50 s gap, own counters). Optional later: Google-account avatar for noreply@ (free), BIMI (paid), Amazon SES if a big mailbox provider keeps junking. | Done |
| A2 | AI spend limits | **Decided 2026-12-08 (owner): leave as they are.** The plans cap what each person can use; the shared alert level stays at the default ($15 an hour, $75 a day) and the free tools keep their own daily cap. The owner is now e-mailed if the alert level is crossed. | Done |
| A3 | Gemini balance warning | **Built 2026-12-08.** (1) the moment Google says the credit is used up (402) or refuses the key, the owner is e-mailed (once an hour at most); (2) when the estimated credit falls below ₹100 the owner is e-mailed (once a day at most). The estimate needs the balance typed in after each top-up (Cost & margin → Google bill check). Needs the deploy. | Owner: type the balance in after every top-up |
| A4 | Monitoring | **Built and live 2026-12-08** (details: `docs/BACKUPS_AND_MONITORING_LIVE.md`): the three public addresses are checked every 5 minutes, alarms for the server status, CPU, and the AWS budget; the API mails the owner about credit, spend, backup AI source, bursts of server errors and a full disk (the API part needs the deploy). No error tracker yet. | **Owner: click the "Confirm subscription" link AWS mailed to rupenbhimani109@gmail.com** |
| A5 | Backups | **Improved 2026-12-08.** Daily + weekly disk snapshots (kept 7 + 4), the bucket is versioned, dumps twice a day (30 days), and a **restore drill passed** (newest dump restored on the server, 54 tables, row counts identical to live). Still missing: a copy outside AWS (the account policy refuses other regions). Choose one: the encrypted export pulled to your Mac (`BACKUP_AND_RESTORE.md`) or a free Cloudflare R2 bucket. | Owner: choose the off-AWS copy |
| A6 | Live database | **Checked 2026-12-08 (read-only).** 17 accounts (1 admin, 15 verified, 7 new in the last 7 days), 29 decks, 19 published posts. Test leftovers: 1 account `qa-livecheck@example.com`, 2 support tickets that are "smoke test" messages. Payments: 7 captured, all rupees, 5 active subscriptions; the first 5 payments (2026-10-31 to 2026-11-18) predate the live keys (2026-11-29) and are test-mode, so the dashboard revenue counts them; the last 2 (2026-11-29, UPI) are the live ones. | Owner decides: delete the 3 test rows and the 5 test-mode payments and subscriptions? |
| A7 | One real payment | Seven payments exist, two of them live (2026-11-29, UPI, ₹700 and ₹1,300). Not yet seen: a renewal, a cancel, a refund, a top-up, or a payment from outside India. | Owner |
| A8 | Razorpay webhook | **The webhook is set up** (owner screenshot 2026-12-08: enabled, 35 events, `https://api.slidesdone.app/api/v1/webhooks/razorpay`, updated 4 Dec). The live database has still received **no** event (table empty), most likely because no live payment or renewal has happened since 4 Dec (the first monthly renewals are due about 2026-12-29). What is not yet proven is that the secret in Razorpay equals `RAZORPAY_WEBHOOK_SECRET` here. **Built 2026-12-08:** if Razorpay calls with a signature that does not match, the owner is e-mailed (needs the deploy). Proof will be the first real event (a small real payment or a renewal), then `select count(*) from webhook_event` should be above 0. | Owner: look at the webhook's delivery log in Razorpay after the next payment |
| A9 | Zoho mailbox plan | Open the Zoho Mail admin console (mailadmin.zoho.in), Subscription (or Billing), check the trial end date, and move the plan to the free one before **2026-12-19**. | Owner |
| A10 | **Google and Microsoft sign-in** | Google sign-up from a blog link has never been tried with a real account. Check that the Google consent screen is **published** (in "Testing" mode only listed people can sign in). Microsoft sign-in is built but switched off in the deploy (`NEXT_PUBLIC_MICROSOFT_AUTH=false`). | Owner: sign up once with a real Google account on the live site; decide whether Microsoft goes on or stays off (then I hide or show the button). |

## B. Should be done before you announce

| # | Item | Notes |
|---|---|---|
| B1 | Site translation warm-up | Run `e2e/warm-translations.mjs` against the live site once so the first visitor in each of the 13 languages is fast. A small Gemini cost. I did not check whether it was done. |
| B2 | Pictures: Unsplash production access | The key is the demo tier (50 requests an hour). Pexels is dropped (no new API keys). **Built 2026-12-08, local, not deployed yet:** every Unsplash photo now shows "Photo by <photographer, linked to the profile> on Unsplash" (editor, present mode, share links), and Unsplash photos added from the Media library or by the assistant are hotlinked instead of copied. Application text and screenshots: `docs/unsplash-application/`. **Approved for production 2026-12-16** (1000 requests an hour). **DONE (checked live 2026-12-20):** `UNSPLASH_HOURLY_LIMIT=1000` is in Parameter Store (`/prompttoppt/test/`, set 2026-12-16) and is in the running server's `.env`. |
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
