# Template names and keywords: what the data says (2026-12-21)

Sources: Search Console export (2 Nov to 18 Dec, Web), Google autocomplete for templates (725 suggestions, 10 categories, `template-autocomplete-2026-12-10.json`), our current template phrases (`apps/web/lib/template-seo.ts`, 215 phrases), the live sitemap, and a few web searches. Autocomplete is what people type, **not a search volume**; Search Console has only ~2,150 impressions, so treat every number as a direction, not a forecast.

## 1. The idea "name templates by keyword" is already built
- About 215 of the 246 template pages already lead with the searched topic ("Technology Radar Presentation Template", "Free Seed Round Pitch Deck Template"). 17 collection pages exist (`/free-templates/pitch-deck-templates`, `sales-presentation-templates`, `business-plan-ppt-templates`, ...).
- Renaming to broad words ("Strategy templates", "Sales templates") would aim at head terms owned by SlideEgg, SlideModel, Template.net, Slidesgo and Canva. Proof from our own data: the collection pages with exactly those names sit at **position 64-68** (sales 68.3, product roadmap 68.1, pitch deck 64.5), while **specific topic pages sit at 7-25**.

## 2. What already gets seen (Search Console, template pages)
| Page / phrase | Impressions | Position | Note |
|---|---|---|---|
| strategy-vision-2030 | 29 | 7.7 | 3 clicks (10% click rate): the best template result |
| tech-tech-radar ("technology radar template") | 37 / 24 | 23 / 24.5 | 1 click |
| viva presentation template | 2 | 9.5 | student topic ranks on page 1 |
| staff introduction deck | 9 | 15.1 | team-intro |
| kpi dashboard free | 2 | 20.5 | |
| education-capstone / capstone presentation | 15 | 22.9 | |
| quarterly report presentation | 3 | 25 | |
| sales leaderboard (template(s)) | 46 | 43-65 | exact topic, still low: rarely searched, little competition but we are new |
| product roadmap (template(s), free, board, deck) | ~20 | 24-95 | many variants, all low; the head term is owned by big libraries |
| product-release-notes | 132 | 6.6 | 0 clicks: head phrase owned by Notion/Atlassian/Canva |

Pattern: **niche, specific, student and operations documents win first** (viva, capstone, staff introduction, technology radar, KPI dashboard, vision 2030). Head phrases do not, yet.

## 3. What people type (template autocomplete, 725 suggestions)
- "template" in 74%, "free" 38%, **"ppt" 30%**, "powerpoint" 23%, "download" 22%, "google slides" 8%, "canva" 1.5%.
- Our titles say "Presentation Template" and never "PPT". "PPT" appears in nearly a third of what people type (and is the main word in India), so it is the one wording gap that shows in the data. (Rules stay: "Free" only on free templates, "Download" only on the free-download ones, no Google Slides claim.)

## 4. Topics people search that none of our 215 phrases covers
Weight = how often the phrase came back in autocomplete (a popularity hint, not volume).
| Topic (examples of the exact phrase) | Weight | What we have today |
|---|---|---|
| **Startup pitch deck** (startup pitch deck examples; startup India pitch deck sample ppt; investor pitch; pre-seed; investment pitch; startup business pitch) | about 138 together | only Seed Round / Series A / Fundraising / Demo Day; no plain "Startup Pitch Deck" or "Investor Pitch Deck" |
| **Annual report** (annual report presentation template free download; school annual report ppt; yearly summary report) | 54 + 10 | only "Annual Review" |
| **Business strategy** / strategic planning / business strategy plan | 32 + 12 | "Strategic Plan", "Strategy Playbook" |
| **Technical presentation** / software architecture | 26 + 8 | System Design, Cloud Architecture (not named "technical presentation") |
| **Team meeting** / staff meeting | 28 | only All-Hands |
| **College presentation**, internship report, industrial training (India students) | 12 + 8 | Capstone, Viva, Thesis exist; no college, internship, industrial training |
| **Business model** / business model canvas | 16 | none |
| **Project proposal**, project plan, action plan, training plan | 10 + 4 + 8 + 4 | Business Proposal, Research Proposal, Proposal Brief |
| **HR presentation** / human resource | 10 | Policy Update, Hiring Plan |
| New product launch, performance report, digital marketing | 4-6 each | Product Launch exists; others no |

Already well covered: business plan (136), sales (116), pitch (95), case study (88), consulting (58), technology (52), HR (50), marketing plan (48).

Competition checked for annual report: well served by SlideEgg, SlideModel, Template.net, SlideTeam (generic); **school and college annual reports are thinner**.

## 4b. Plan, in order
1. **Wording (small, one release):** put "PPT" into template titles, headings and descriptions and into the 17 collection titles where it fits within the 60-character title limit. Covered by suite 145 #19 and the template-seo tests. Expected: more of the 30% of searches that contain "ppt".
2. **Re-point existing templates (cheap):** where an existing design already fits a missing phrase, give it that phrase (for example "Startup Pitch Deck", "Business Strategy Plan", "Technical Presentation", "Team Meeting"). Titles must stay unique (suite check).
3. **Round 16 of new templates (design work, your approval):** Startup Pitch Deck (India angle), Annual Report (plus a School/College annual report), Business Model Canvas, Project Proposal, Team Meeting, College/Internship Report, Action Plan, HR Presentation. Each new one needs its own sample deck and photos (photos are the weak spot).
4. **Authority to the pages that rank 7-25:** links to vision-2030, tech radar, viva, capstone, staff introduction pages (share them on Peerlist posts, the 16 free downloads as the hook).
5. **Re-measure 2027-01-09** with the same export.

## 4c. Built 2026-12-21 (steps 1 and 2, local, not pushed)
- **Titles:** a topic template reads "Free Seed Round Pitch Deck PPT Template" (premium: no "Free"; the 16 free downloads: "... PPT Template Download"). A trailing "Presentation" is dropped first ("Business Plan Presentation" → "Business Plan PPT Template"). A one-word topic keeps "Presentation" ("Free Technical Presentation Template Download", "Thesis Presentation") because "Technical PPT" is not what people type. Style-named templates try "Free Orbit: Pitch Deck PPT Template" first. Still 47 characters at most. Headings (H1) are unchanged.
- **Descriptions:** the lead says "PPT template" where the title does.
- **17 collections:** "(PPT)" is added to the title ("Free Pitch Deck Templates (PPT)") unless the keyword already says PPT. The keyword field itself is unchanged (it drives the H1, menus, footer).
- **Seven re-points** (each checked against the template's real sample deck): pitch-seedling → Startup Pitch Deck; pitch-raise → Investor Pitch Deck; strategy-annual-review → Annual Report and Review; strategy-keystone → Business Strategy Plan; strategy-horizon-plan → Strategic Plan; tech-circuit → Technical Presentation; sales-proposal-brief → Project Proposal.
- **Tests:** `apps/web/lib/template-seo.test.mjs` (21 web tests pass: unique phrases, 47 characters, no "Presentation PPT", "Free"/"Download" honesty, descriptions ≤158 and no Google Slides/"no watermark" claim); suite 145 passes 54/54 on the dev server (its Annual Review phrase updated).
- **Still needs round 16 (step 3):** Team Meeting, Business Model Canvas, College/Internship/Industrial Training, HR Presentation, Action Plan, School/College Annual Report. These cannot be re-pointed: no existing deck is about them.
- **Re-measure:** 2027-01-09 with the same Search Console export; compare impressions and position for the 7 re-pointed pages and the 17 collections.

## 5. Not recommended
- Renaming everything to head terms ("Strategy templates"): same names the collection pages already have, at position 64-68.
- Chasing "free download"/"no sign up" for templates we cannot offer (rule: only the 16 free downloads).
- Google Slides wording (no export).
