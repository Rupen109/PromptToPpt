# Brand profiles kit (action plan #11)

Why: search and answer engines tie the name "SlidesDone" to slidesdone.app mostly through pages **we run on other sites** that link back to us. Today none is listed in
the site's data. The code is ready: add each real address to `SOCIAL_PROFILES` in `apps/web/lib/seo.ts` and `sameAs` appears on the organisation automatically
(suite `145-seo` check #11 guards the shape). Nothing is claimed until then.

Rules: only pages that exist and that you run. Every profile links back to `https://slidesdone.app`. Same name everywhere: **SlidesDone**. Same logo everywhere:
`https://slidesdone.app/android-chrome-512x512.png`. No review, rating or customer-count claims on any profile (we have none to show yet).

## Text to paste (facts that are on the site today)

- **Name:** SlidesDone
- **Website:** https://slidesdone.app
- **One line (up to 150 characters):** AI presentation maker: type a topic or add a PDF, Word file or link and get a designed, editable deck in seconds. Start free.
- **Short description:** SlidesDone (slidesdone.app) is an AI presentation maker. Type a topic or add a PDF, Word file, web page or YouTube link and get a designed,
  editable deck in seconds, with templates, animations and Edit with AI. Free to start: 150 credits a month.
- **Contact:** support@slidesdone.app

## Which profiles, in this order

| # | Profile | Why | Needs |
|---|---|---|---|
| 1 | LinkedIn company page | The strongest brand signal for a software product; shows up for the brand search | Your personal LinkedIn login; category "Software Development"; website and logo |
| 2 | YouTube channel (handle `@slidesdone` if free) | Demo videos are cited by answer engines; also useful for guides | A Google account; channel name, logo, link to the site |
| 3 | Product Hunt product page | A third-party listing that names the product and links to it | A Product Hunt account; fill it in even before a launch |
| 4 | Instagram / X / Facebook | Optional; only if you will post. An empty profile adds nothing | — |
| 5 | GitHub organisation | Only if there is real public code (a public repo). Skip otherwise | — |

## Status (2026-12-10)

- Done, in `SOCIAL_PROFILES`: LinkedIn `https://www.linkedin.com/company/slidesdone`, Instagram `https://www.instagram.com/slidesdone/`, YouTube `https://www.youtube.com/@SlidesDoneAI` (and its channel address `https://www.youtube.com/channel/UCspGlxJLq8JsGE9LiKMepNw`), all given by the owner; X `https://x.com/slidesdone` (given 2026-12-10, answers 200 as "slidesdone (@slidesdone)").
- Owner will create: Reddit. Product Hunt is still open.
- Not created, do not exist: `github.com/slidesdone`.

## After creating them

1. Send me the addresses. I add them to `SOCIAL_PROFILES`, run suite 145, and they appear in the site data on the next deploy.
2. Make each profile link back to `https://slidesdone.app` (the link in the profile's website field).
3. Recheck on 2027-01-09 with the six grounding queries from the audit (brand-name queries) to see whether the brand search now shows the profiles.
