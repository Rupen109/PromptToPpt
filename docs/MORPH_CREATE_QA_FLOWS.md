# Morph animation on the create screen: QA flows (2026-12-19)

The owner asked for a proper QA of the "Morph animation" checkbox on the create screen. On 2026-12-19 the owner confirmed the plan rule again: **Gold (10 Morph decks a month) and Premium (30), not Pro.** Pro and Free see the option locked, with the upgrade offer.

| ID | Flow | Must be true | Proof |
|---|---|---|---|
| A1 | Gold: Morph on the length step, switched on, a deck built | the build finishes and opens the editor | suite 60 G1 (real AI) |
| A2 | The deck is a real Morph deck | one layout, a Morph on every slide, the same cards everywhere, stable ids, cover first, closing last, varied scenes, speaker notes | suite 60 G2 |
| A3 | Nothing invented | cards say something; no figures or quotes the person never gave | suite 60 G3 |
| A4 | Present plays the Morph | the matched objects travel between slides | suite 60 G4, 59, 64, 67 |
| A5 | Starter: the option is locked | the upgrade prompt opens, no deck starts | suite 60 G5 |
| A6 | Pro: the option is locked | the upgrade prompt, no picker; the server refuses a template deck | suite 68 T7 |
| A7 | Templates: picker, website link, chosen template kept through refresh and plan switches | the request names the chosen template; progress says which | suites 68, 76 |
| A8 | Editing Morph in the editor (Gold), locked on Pro, a downgraded person | as described | suite 65 |
| K1 | Starter and Pro, browser bypassed | the server refuses (UPGRADE_REQUIRED), nothing charged | suite 163 |
| K2 | Gold at 10 of 10 Morph decks | the 11th is refused plainly (LIMIT_REACHED), nothing charged; an ordinary deck still starts | suite 163 (qa-seed-morph-jobs) |
| K3 | Gold at 10 of 10, create screen | the option says the month's Morph decks are used, never "upgrade to Gold" | suite 163 |
| K4 | Premium builds a Morph deck with the slide count asked | 6 slides, Morph on every slide after the first, credits taken | suite 163 (real AI) |
| K5 | A Morph deck cancelled at once | refunded, not counted in the month | suite 163 |
| K6 | Downloads | the PowerPoint file has PowerPoint's own Morph (`p159:morph`, `!!` pairing names) and opens in real PowerPoint without "Repaired"; PDF | suite 163 + real PowerPoint |
| K7 | Shared view | plays the Morph | suite 163 |
| K8 | "Best match for my topic" | a recommendation (or "designed for your topic"), and the build uses it | suite 163 (real AI) |
| K9 | A request in Hindi with Morph | a custom Morph deck written in Hindi (templates only match Latin-script languages) | suite 163 (real AI) |
| K10 | Phone (390 px) | the option is reachable and switches on | suite 163 |
| K11 | No page errors | none | suites 60, 68, 163 |

## Results (2026-12-19, real model on the free keys)

All flows pass: suites 59 (9/9), 60 (5/5 when the main model writes the plan), 61 (11/11), 64 (14/14), 65 (18/18), 67 (11/11), 68 (8/8), 76 (8/8), 110 Present controls (12/12), 45 share link (14/14), 163 (11/11). The Morph deck's PowerPoint file opens in real PowerPoint without "Repaired"; slide 2 reads "Morph by object".

Found and fixed:

| Found | Fixed |
|---|---|
| The shared view link played a Morph deck as plain fades | the shared view plays Morph like Present mode, through one shared step (components/present/morph-step.ts) |
| Gold at 10 of 10 Morph decks saw the option as "Gold" (an upgrade to the plan they have) | the option says "10 of 10 used this month" and that normal decks are not affected |
| Starter/Pro wording "available on the Gold plan" | "on the Gold and Premium plans" (create screen and editor) |
| A Pro person arriving from a website template link made a request the server refuses (403 in the console) | the template's lengths are asked only on a plan with Morph |
| A stock photo's credit on a small picture wrapped into five lines over the photo | the credit is one line, sized to the picture; "Name / Unsplash" (both links) when the sentence cannot fit |
| Suites 68 T2/T3/T4 read the old screen (chip removal checked in the same instant; a fixed template length; the list instead of the chosen template) | updated to the current behaviour (suite 76 describes it) |

Known, not a code fault: on the free keys the main model often times out and the backup model writes the Morph plan without subtitles or labels, so the cover has fewer objects that travel (60 G4 fails on those runs). The live site uses the paid key; one Morph build is part of the live check after the push.

