# Template categories: what competitors have that SlidesDone does not

Checked: **2026-12-17**. This is research only. No repo files were changed.

## 0. How this was done, and how far to trust it

- **Competitor pages.** I read each competitor's own template or category page with WebFetch. Where a site refused automated reading (HTTP 403), I did not try to get around it. For those sites I used search-result snippets of their category pages instead, and marked them as such.
- **Our side.** I read the catalogue and categories from the repo, without changing anything:
  - `packages/theme/src/templates/categories.ts`
  - `apps/web/lib/template-catalog.generated.json`: 232 designs (pitch 30, sales 33, marketing 31, strategy 34, product 21, education 31, tech 13, reports 13, case-studies 13, team 13)
  - `apps/web/lib/template-landing.ts`: the 10 /free-templates landing pages
- **Demand evidence.**
  1. The owner's file `docs/seo/keyword-status-2026-12-17/autocomplete-2026-12-17.csv`. Its seeds were about the product, so it holds only a few category phrases. The ones it has are quoted below.
  2. A new probe of Google autocomplete today, run by me: 77 category seeds such as "medical ppt template" and "diwali ppt". The client was `suggestqueries.google.com`, `client=firefox`.
     - For each seed I record **how many of the 10 suggestions Google returned** and how many were of subtype 512, which is Google's main-index suggestion.
     - This shows that people type the phrase. **It is not search volume.**
     - Caveat: `gl=in` and `gl=us` returned identical lists, so this probe cannot separate India from the US. India-specific words (Diwali, viva, mini project, "nursing education") are India evidence by their nature.
     - The raw output is in `scratchpad/ac/out.txt` and `scratchpad/ac/out2.txt`.
  3. WebSearch checks of the form "<category> ppt template free". These show whether dedicated landing pages rank. WebSearch is US-only.

## 1. What each competitor shows (sourced, 2026-12-17)

| # | Competitor | Source and how it was read | Categories shown |
|---|---|---|---|
| 1 | **Slidesgo** | https://slidesgo.com/ (menus, fetched). Also https://slidesgo.com/thesis-defense (search) | **Collections:** Trends 2026, Slidesclass, Infographics, Multi-purpose, Editable in Canva.<br>**Business:** Technology, Law, Sport, Architecture, Fashion, Money.<br>**Marketing:** Newsletter, Campaign, Instagram, Social Media.<br>**Medical:** Health, Mental Health, Disease, Case Report.<br>**Popular:** Food, Nature, Travel, Water, Space.<br>**Style:** Minimalist, Simple, Aesthetic, Cute, Professional, Vintage, plus 14 colours.<br>**Education by type:** Back to School, About Me, Thesis Defense, Lesson, Workshop, Printable.<br>**Education by subject:** History, Science, Art, Math, Biology, Chemistry, Geography, Psychology, Literature.<br>**Education by level:** Pre-K to University.<br>**Tags:** Research, Environment, Culture, Music and more.<br>Also has themes (no menu entry seen) for Diwali, Indian Independence Day, Republic Day, wedding, birthday and internship report. |
| 2 | **SlidesCarnival** | https://www.slidescarnival.com/ (menus, fetched) | **Education:** Math, Science, History, Social Studies, English, Biology, Slide Lessons, Worksheet, Quizzes, Poster, Research.<br>**Business:** Business Plan, Pitch Deck, Proposal, Strategy, Marketing, Sales, Report, Tracker, Invoice, Resume, Training.<br>**Hubs:** Medical, Tech, Infographics, Pop Culture, Year in Review.<br>**Other tags:** Medical, Sports, Food, Travel, Nature, Art, Music, Morph, Winter, New Year, Christmas.<br>**Trends:** Morph, Jeopardy, Family Feud, Back to School, Interactive Games.<br>**Style:** Aesthetic, Cool, Creative, Cute, Minimalist, Elegant, Modern, Professional, Simple, Animated. |
| 3 | **Canva** | **Refused (403)** on https://www.canva.com/presentations/templates/. Search snippets only | Category URLs seen in results: /presentations/templates/ events-and-special-interest (wedding, birthday, charity, awards), wedding, creative, professional, simple, cool, animated, slides, learn-from-home.<br>Snippets also mention Keynote, Conference, Startup, Marketing, Finance, Brand Guidelines, Portfolio and University. Canva template search pages exist for "doctor" and "nursing".<br>Snippet counts: about 20,135 presentation templates and about 15,853 in education. **Not verified on the live page.** |
| 4 | **Gamma** | **Refused (403)** on https://gamma.app/templates. Search snippets of `gamma.app/templates/categories/*` | Brochure (34), Business planning (93), Ebook (3), Event (75), Infographic (6), Just for fun (12), Lesson (168), Marketing materials (88), Meeting (42), Pitch deck (138), Portfolio (44), Project management (12), Proposal (143), Report (114), Research (66), Resume (3), School project (47), Social media (1), Training (93).<br>Counts come from cached snippets and may have changed. |
| 5 | **MagicSlides** | https://www.magicslides.app/templates (fetched) | **No topic categories.** Only "Single Slide Templates", "Full Presentation Templates" and "Thank You Slide Templates". /ppt-templates filters only by format and language. |
| 6 | **Presentations.ai** | https://www.presentations.ai/templates (fetched) | **Categories:** Education, Pitch Deck, Sales, Marketing, Creative, Startups, Business, HR & Training.<br>**Quick links:** Pitch Deck, Business Plan, QBR, Marketing Plan, Resume.<br>**Use-case paths:** raising funding, selling, updating leadership, launching a campaign, onboarding, teaching or studying. |
| 7 | **Beautiful.ai** | https://www.beautiful.ai/presentation-templates (fetched). Also /templates, which lists slide types | **15 collections:** Pitch Decks, Proposals, Plans & Strategies, Reports & Reviews, Sales & Enablement, Branding & Creative, Operational, Research & Insights, Training & Education, Events, Portfolio, Product Launch, Recruitment, Internal Comms, Investor Relations.<br>**Templates seen:** Company Profile, Company Overview, Master Thesis, PhD Defense, Academic Research, Clinical Results, About Me, Digital Resume, Real Estate, Legal, Conference, Event Recap, Webinar Recap, 30-60-90. |
| 8 | **Plus AI** | https://www.plusai.com/templates (fetched; plusdocs.com redirects here) | **Categories:** Consulting, Vertical, Client proposal, Background, Dark Mode, Academic, Online course, Colorful, Onboarding, Strategy, Branding, Design, Minimal, Case Study, Job interview, Infographics, Aesthetic, Fun, Education, Professional. |
| 9 | **Pitch.com** | https://pitch.com/templates renders in the browser, so I read https://pitch.com/sitemap_templates.xml instead | **/templates/collections/:** Product, Agency, Brand, Modern, Project-proposal, Project-plan, Portfolio, Professional, Creative, Simple, Report, Research, Proposal, Strategy, UX, Business, Sales, Design, Startups, Marketing, Pitch-deck. |
| 10 | **SlidesAI** | https://www.slidesai.io/templates (fetched) | **Categories:** Business, Education, Healthcare, Infographics, Marketing, Pitch Deck, Portfolio, Workshop.<br>**Top searches:** Project, Proposal, Agency.<br>**106 templates, including:** Thesis Defense, Research Proposal, Internship Report, Medical, Real Estate, Quiz, Jeopardy, Post Event Recap, Event Sponsorship, Resume, Yearbook. |
| 11 | **Google Slides gallery** | Built into Slides, so it cannot be fetched. Second-hand only (Alphr, Yahoo Tech, via search). **Unverified** | **Personal:** Portfolio, Photo Album, Recipe Book, Yearbook, Party Invite.<br>**Work:** Professional Profile, Consulting Proposal, Pitch, Status Report, Case Study.<br>**Education:** Lesson Plan, Book Report, Project Report. |

## 2. Categories competitors have that we don't (synonyms merged)

- **"Explicit"** means a category, collection or filter in the competitor's own navigation.
- **"(T)"** means the competitor has only individual templates of that kind.
- **"Ours today"** says whether we have any designs of that kind, even without their own page.

| Missing category (merged synonyms) | Explicit at | Count (explicit) | Template-only at (T) | Ours today |
|---|---|---|---|---|
| Thesis defense / viva / research (academic) | Slidesgo, SlidesCarnival, Beautiful.ai, Plus AI, Gamma, Pitch | **6** | SlidesAI | 3 thesis/viva designs (Viva, Journal, Thesis Defense), plus Research Report and Research Case. **No page.** |
| Infographics / diagrams (timeline, SWOT, process) | Slidesgo, SlidesCarnival, SlidesAI, Plus AI, Gamma, Beautiful.ai (slide types) | **6** | — | Spread across decks. No page. |
| Proposals (business, project, research) | SlidesCarnival, Beautiful.ai, Gamma, Pitch (2 collections), Plus AI, SlidesAI (top search) | **6** | Google Slides | 5 sales proposals inside "Sales & Proposals". No project or research proposal page. |
| Training / workshop / webinar | SlidesCarnival, Slidesgo, Beautiful.ai, Gamma, SlidesAI, Presentations.ai | **6** | — | Inside Education (Workshop, Bootcamp, Webinar, Safety Briefing). Blended. |
| Personal: about me, self-intro, resume, portfolio, job interview | Slidesgo (About Me), SlidesCarnival (Resume), Beautiful.ai (Portfolio), Gamma (Portfolio, Resume), Pitch (Portfolio), SlidesAI (Portfolio), Plus AI (Job interview), Presentations.ai (Resume) | **8** | Google Slides (Portfolio, Profile) | 1 "Portfolio" design in case-studies. Nothing else. |
| Style collections (minimalist, aesthetic, professional, dark, cute, animated) | Slidesgo, SlidesCarnival, Canva (snippets), Plus AI, Pitch | **5** | — | Designs exist, but there is no style browse. |
| Events and celebrations (wedding, birthday, Christmas, festivals, conference, event recap) | SlidesCarnival (Christmas, New Year, Year in Review), Canva (Events & special interest, Wedding), Beautiful.ai (Events), Gamma (Event) | **4** | Slidesgo (Diwali, Independence and Republic Day, wedding, birthday themes), SlidesAI (event recap, sponsorship) | None. |
| Business plan | SlidesCarnival, Presentations.ai, Gamma (Business planning), Beautiful.ai (Plans & Strategies) | **4** | Slidesgo | Keyword only, on the Business page. No design named for it. |
| Medical / healthcare | Slidesgo (Medical: Health, Mental Health, Disease, Case Report), SlidesCarnival (Medical hub), SlidesAI (Healthcare) | **3** (4 with Canva's doctor and nursing search pages) | Beautiful.ai (Clinical Results) | **None.** |
| Project management / project plan / meetings | Gamma (Project management, Meeting), Pitch (Project-plan), Beautiful.ai (Operational, Internal Comms) | **3** | Presentations.ai (QBR) | Partly covered (OKR, Risk Register, All Hands). |
| School subjects / grade level (science, history, maths, biology…) | Slidesgo (9 subjects, 5 levels), SlidesCarnival (6 subjects) | **2** | SlidesAI (graded lessons) | All in one Education page. |
| Student / school / college project | Gamma (School project, 47) | **1** | Slidesgo (college final-year project, capstone), SlidesAI (student project) | Capstone, Group Project, Seminar exist. **No page.** |
| Branding / creative / agency | Beautiful.ai, Pitch (Brand, Agency, Creative), Plus AI (Branding), Presentations.ai (Creative) | **4** | — | Brand Pulse, Sticker Sheet in Marketing. |
| Games / quiz | SlidesCarnival (Games, Quizzes, Jeopardy, Family Feud) | **1** | Plus AI, SlidesAI | None. Needs links and timers in the editor. |
| Company profile / investor relations | Beautiful.ai (Investor Relations) | **1** | Beautiful.ai (Company Profile, Company Overview), Pitch (Company Overview) | None. |
| Industries (real estate, finance, law, agriculture, food, travel, sports, fashion, architecture, nature) | Slidesgo (8 of these), SlidesCarnival (6) | **2** | Beautiful.ai, SlidesAI (real estate) | None. |

MagicSlides has no topic categories, so it adds nothing to any row. Its library is layout-only.

## 3. Demand evidence per category

The figures in brackets come from my autocomplete probe: (suggestions returned of 10 / how many were main-index suggestions). The owner's CSV signal is quoted where it exists.

| Category | Autocomplete phrases (probe) | Owner CSV (2026-12-17) | Dedicated ranking pages (WebSearch) |
|---|---|---|---|
| Medical / healthcare | **"medical ppt"** (10/10), e.g. "medical ppt templates free download", "medical ppt background".<br>"case presentation ppt" (10/7): "…medical pdf", "…for pharm d".<br>"seminar ppt in nursing education", "lesson plan ppt in nursing education", "journal club ppt" (10/2).<br>Also "nursing ppt template", "healthcare ppt template" | "morph powerpoint template medical" (2), "ai healthcare ppt" (2), "ai ppt maker for medical students" (2), "ai slide healthcare" (1, IN) | Template.net /presentations/medical, SlideEgg, GraphicMama roundup, Tuts+. Slidesgo /medical (47+ listing pages) |
| Thesis / viva / research | **"thesis defense ppt"** (10/7): "…template free download", "…format", "…canva".<br>**"research proposal ppt"** (10/10): "…for phd interview".<br>"viva ppt" (10/2): "phd viva ppt".<br>"research ppt template" (10/3) | "free ppt templates for research paper presentation" (1, IN) | https://slidesgo.com/thesis-defense (56+ listing pages), Freepik blog, Creative Market |
| Student / college project, seminar, internship | **"seminar ppt"** (10/10).<br>"final year project ppt" (10/6): "…for civil engineering".<br>"mini project ppt" (10/5): "…for cse".<br>"college project ppt" (10/3).<br>"school project ppt" (4/1).<br>**"internship ppt"** (10/9): "internship ppt for college students".<br>"professional ppt templates free download for project presentation" | "free ppt templates for project presentation" (2), "ppt templates free download for project presentation" (2), "ppt templates for project presentation" (1, IN), "presentation templates for students" (1, IN), "ai ppt maker for students / college / engineering / school" (2 each), "ppt for students" (2) | Slidesgo college-final-year-project, capstone; Template.net /college/ppt; SlideEgg; SlideTeam "final year project" |
| About me / self-intro / resume / portfolio | **"self introduction ppt"** (10/10): "…for students", "…for college students".<br>"about me ppt" (10/5).<br>"portfolio ppt template" (10/2).<br>"resume ppt template" (5/1): "cv ppt template" | "ppt resume maker" (2) | Slidesgo about-me-for-students, Adobe Express /presentation/about-me, Template.net /presentations/about-me, SlideModel; Slidesgo /portfolio |
| Proposals | "business proposal ppt" (10/6): "…example for students".<br>"project proposal ppt" (10/5).<br>"research proposal ppt" (10/10).<br>"proposal ppt template" (3/2) | — | Beautiful.ai /presentations/business-proposal, SlideModel, PandaDoc, Visme, Template.net, Smartsheet |
| Business plan | "business plan ppt template" (8 own, 1 main): "…free download", "…canva" | — | Piktochart /presentations/business-plans, Template.net /presentations/business-plans, Microsoft Create, Slidesgo |
| Company profile | **"company profile ppt"** (10/10): "…template free download", "…sample" | "free ppt templates for corporate presentation" (1, IN) | SlideModel, WPS, Template.net /profile/company, Upmetrics |
| Festivals and celebrations (India first) | **"diwali ppt"** (10/10), **"birthday ppt"** (10/10), **"christmas ppt"** (10/10), **"farewell ppt"** (10/10), "wedding ppt" (10/8), "teachers day ppt" (10/5), "ganesh chaturthi ppt" (10/5), "annual day ppt" (10/3, "…for school"), "independence day ppt" / "republic day ppt" (10/1–2, "…for kids"), "holi ppt", "new year ppt template", "valentine ppt" | "free slides templates christmas" (2) | Slidesgo /theme/diwali, SlideEgg (many Diwali pages), Slidesgo indian-independence-day, Template.net india-republic-day, Canva /presentations/templates/events-and-special-interest/, Slidesgo our-wedding and birthday-party |
| Events (business) | "event ppt template" (8 own), "webinar ppt template" (6/2), "conference ppt template" (seen as a related suggestion) | — | Gamma /templates/categories/event, Beautiful.ai Events |
| Style collections | **"professional ppt templates"** (10/10, including "…for project presentation"), "animated ppt templates" (10/5, "…free download for project presentation"), "aesthetic ppt template" (9 own, "…free download for students"), "minimalist ppt template", "dark ppt templates", "cute ppt template" (10/3) | "ppt templates professional" (2), "slide templates cute" (1), "morph powerpoint template free download aesthetic" (2), "free ppt templates with animation" (1) | https://slidesgo.com/minimalist, https://slidesgo.com/aesthetic |
| Infographics / diagrams | "swot analysis ppt" (10/7, "…for students"), "timeline ppt template" (10 own), "infographic ppt template" (8 own) | — | Slidesgo Infographics, SlidesCarnival Infographics hub |
| School subjects / teachers | "science / history / biology / chemistry ppt template" (9–10 own each, e.g. "history ppt template morph"), "lesson plan ppt" (10/6), "book report ppt" (10/1) | "free slides templates for teachers" (2), "ai slide generator for teachers free" (4), "ppt maker for teachers" (1) | Slidesgo subject pages; SlidesCarnival Math, Science, History |
| Quiz / games | "quiz ppt template" (9 own, "…with timer free download") | "ppt games for students" (2) | SlidesCarnival Games; Template.net and Slidelizard Jeopardy |
| Industries | real estate, finance, law, agriculture, fashion, architecture, food, travel, sports "ppt template" (6–10 own each) | — | Template.net, Slidesgo, SlideEgg pages for each |

## 4. Recommendation: top missing categories, ranked by demand × fit

Ranking logic:
- **Demand:** autocomplete depth plus whether dedicated pages rank.
- **Competitor count.**
- **Fit:** business, education or personal use, India-first; whether AI content generation adds value; build cost, given what we already have.

**Note for building.** The owner's rule is that every category gets about 6 light and 6 dark designs, never all dark. Every new page also has to follow the `add-a-template` skill: search phrase, thumbnails, tests.

### 1. Thesis defense, viva & research
- **Search phrases:** "thesis defense ppt template", "viva ppt", "research proposal ppt", "free ppt templates for research paper presentation"
- **Competitors:** 6 explicit (Slidesgo, SlidesCarnival, Beautiful.ai, Plus AI, Gamma, Pitch) plus SlidesAI (T)
- **Example page:** https://slidesgo.com/thesis-defense
- **Why first:** we already own 5 fitting designs (Viva, Journal, Thesis Defense, Research Report, Research Case). It needs a landing page plus a few more designs.
- **Deck types:**
  - master's / PhD thesis defense
  - viva voce (India: "phd viva ppt")
  - research proposal (PhD interview)
  - journal club / research paper presentation

### 2. Student projects & seminars (college, school, final-year, mini project, internship)
- **Search phrases:** "seminar ppt", "final year project ppt", "mini project ppt for cse", "internship ppt for college students", "free ppt templates for project presentation"
- **Competitors:** Gamma (School project, 47), plus Slidesgo and SlidesAI (T)
- **Example pages:** https://gamma.app/templates/categories/school-project, https://slidesgo.com/theme/college-final-year-project
- **Why:** the largest India student demand in both data sets. It matches the planned "AI PPT maker for students" page. Capstone, Group Project and Seminar already exist.
- **Deck types:**
  - final-year engineering project (problem, proposed system, method, architecture, results)
  - mini project
  - technical seminar
  - internship report
  - school project (science, social)

### 3. Medical & healthcare
- **Search phrases:** "medical ppt templates free download", "case presentation ppt", "nursing ppt template", "journal club ppt"
- **Competitors:** Slidesgo, SlidesCarnival, SlidesAI (explicit); Canva (doctor and nursing pages); Beautiful.ai (T)
- **Example pages:** https://slidesgo.com/medical, https://www.slidescarnival.com/tag/health
- **Why:** "medical ppt" fills all 10 suggestions, all from the main index. India has a very large medical, nursing and pharmacy student base. **We have zero designs.**
- **Deck types:**
  - clinical case presentation
  - nursing seminar / lesson plan (nursing education)
  - hospital or clinic profile
  - health awareness talk (disease, public health)
  - pharma or health-tech pitch

### 4. About me, self-introduction, resume & portfolio
- **Search phrases:** "self introduction ppt for students", "about me ppt template", "portfolio ppt template", "resume ppt template"
- **Competitors:** 8 explicit (Slidesgo, SlidesCarnival, Beautiful.ai, Gamma ×2, Pitch, SlidesAI, Plus AI, Presentations.ai), plus Google Slides
- **Example pages:** https://slidesgo.com/theme/about-me-for-students, https://slidesgo.com/portfolio
- **Why:** the most common competitor category we lack. It fits personal use and job seekers well.
- **Deck types:**
  - self-introduction (first class / college)
  - job interview presentation
  - visual resume / CV
  - design or project portfolio
  - 30-60-90 plan

### 5. Proposals (business, project, research)
- **Search phrases:** "business proposal ppt template", "project proposal ppt", "research proposal ppt"
- **Competitors:** 6 (SlidesCarnival, Beautiful.ai, Gamma 143, Pitch ×2, Plus AI, SlidesAI)
- **Example pages:** https://gamma.app/templates/categories/proposal, https://www.beautiful.ai/presentations/business-proposal
- **Why:** today proposals sit inside Sales and are all sales-y. Students and the NGO, construction and IT-services sectors search "project proposal". Five sales proposals can be cross-listed.
- **Deck types:**
  - client / service proposal
  - project proposal (student or IT)
  - grant / funding proposal
  - consulting proposal

### 6. Company profile & corporate overview
- **Search phrases:** "company profile ppt template free download", "free ppt templates for corporate presentation"
- **Competitors:** Beautiful.ai (Investor Relations collection, Company Profile and Overview templates) and Pitch (Company Overview). Only 1 competitor has it as a category.
- **Example page:** https://slidemodel.com/templates/free-company-profile-powerpoint-template/
- **Why ranked high despite few competitors:** "company profile ppt" fills all 10 suggestions, all from the main index. Indian small businesses and exporters make these constantly, and AI writing it from a website or URL is a natural fit with the existing url-to-ppt tool.
- **Deck types:**
  - company profile
  - corporate overview / capabilities deck
  - investor-relations update
  - manufacturer / exporter profile

### 7. Business plan
- **Search phrases:** "business plan ppt template free download"
- **Competitors:** SlidesCarnival, Presentations.ai, Gamma (93), Beautiful.ai
- **Example pages:** https://piktochart.com/templates/presentations/business-plans/, https://www.template.net/presentations/business-plans
- **Why:** we put the phrase on the Business page but have no business-plan design. A split-out page can reuse some strategy and pitch designs.
- **Deck types:**
  - startup business plan
  - small business / shop plan
  - restaurant or café plan
  - one-page plan (lean canvas)

### 8. Festivals & celebrations (India first, then global)
- **Search phrases:** "diwali ppt", "christmas ppt template", "teachers day ppt", "independence day ppt for kids", "annual day ppt for school", "farewell ppt for colleague", "birthday ppt", "wedding ppt"
- **Competitors:** SlidesCarnival (Christmas, New Year), Canva (Events & special interest, Wedding), plus Slidesgo (T: Diwali, Republic and Independence Day, wedding, birthday)
- **Example pages:** https://slidesgo.com/theme/diwali, https://www.canva.com/presentations/templates/events-and-special-interest/
- **Why:** very strong autocomplete (Diwali, birthday, Christmas and farewell all 10/10), and seasonal. Indian schools assign "Diwali ppt" or "Independence Day ppt" every year. It is lower business value per user, but cheap SEO and good for students.
- **Deck types:**
  - festival explainer for school (Diwali, Holi, Ganesh Chaturthi)
  - national day (Independence / Republic Day)
  - Teachers' Day / annual day / farewell
  - birthday / wedding / anniversary slideshow
  - Christmas / New Year
- **Note:** if this is built, the deck language and picture rules need care, for example religious imagery from Unsplash.

### 9. Style collections: Professional, Minimalist, Aesthetic, Dark, Animated
- **Search phrases:** "professional ppt templates free download for project presentation", "aesthetic ppt template free download for students", "animated ppt templates"
- **Competitors:** Slidesgo, SlidesCarnival, Canva, Plus AI, Pitch
- **Example pages:** https://slidesgo.com/minimalist, https://slidesgo.com/aesthetic
- **Why:** strong demand ("professional ppt templates" 10/10), and it needs **no new designs**. It tags the existing 232. "Animated" maps to our Morph family, which is our real difference.
- **Pages:** Professional, Minimalist, Aesthetic, Dark, Animated (Morph)

### 10. Events, conferences & webinars (business)
- **Search phrases:** "event ppt template", "webinar ppt template", "conference ppt template"
- **Competitors:** Beautiful.ai (Events), Gamma (Event, 75), Canva (conference and webinar snippets), SlidesAI (T)
- **Example page:** https://gamma.app/templates/categories/event
- **Deck types:**
  - event plan / run-of-show
  - event recap / post-event report
  - sponsorship deck
  - conference talk / webinar slides (Webinar already exists)
- **Note:** this could be merged with #8 as one "Events & celebrations" page if the owner wants fewer pages.

### 11. Infographics & diagrams (SWOT, timeline, process, org chart)
- **Search phrases:** "swot analysis ppt for students", "timeline ppt template", "infographic ppt template"
- **Competitors:** 6 (Slidesgo, SlidesCarnival, SlidesAI, Plus AI, Gamma, Beautiful.ai)
- **Example page:** Slidesgo Infographics collection (from its menu at https://slidesgo.com/)
- **Fit:** medium. These are slide kinds, not deck topics. They work best as "one-deck tools", e.g. "SWOT analysis PPT", that AI fills from a company name.
- **Deck types:**
  - SWOT / PESTLE
  - project timeline / Gantt
  - process / flowchart
  - org chart

### 12. School subjects & teachers' lessons (split of Education)
- **Search phrases:** "science ppt template", "history ppt template", "biology ppt template", "chemistry ppt template", "lesson plan ppt", "free slides templates for teachers"
- **Competitors:** Slidesgo (9 subjects, 5 levels), SlidesCarnival (6 subjects), SlidesAI (T, graded lessons)
- **Fit:** strong for teachers. These could be sub-pages of the existing Education page rather than new designs. Science Lab, Observatory, Problem Set and Art Room already map to subjects.

### Lower priority (have them in mind, don't build now)

- **Quiz & games** (SlidesCarnival; "quiz ppt template with timer"): needs interactive links and timers.
- **Industries:** real estate, finance, law, agriculture, food, travel, sports, fashion, architecture. Demand exists for each, but an AI maker writes industry content into any design. Real estate and finance are the best of these if one is chosen.
- **Project management / meetings:** Gamma, Pitch and Beautiful.ai have it. We are partly covered by Strategy and Team.
- **Branding / brand guidelines:** Pitch, Beautiful.ai, Plus AI, Canva.

## 5. Our existing categories that are weaker than competitors'

Design counts are not like for like: Gamma, Canva and Slidesgo libraries are 10 to 100 times larger. The main gap is **sub-categories they split out that we bury**.

| Our category (designs) | What competitors split out that we don't | Suggested fix |
|---|---|---|
| **Education & Training (31)** | Slidesgo splits by type (Thesis Defense, Lesson, Workshop, About Me, Back to School), subject (9) and level (5). Gamma splits Lesson (168), School project (47), Research (66) and Training (93). Beautiful.ai has Training & Education and Research & Insights. | Split into Thesis & research (#1), Student projects (#2), Teachers & lessons (#12) and Training & workshops (corporate). Thesis, Viva, Seminar, Capstone and Group Project are invisible as a group today. |
| **Business & Strategy (34)** | Business plan is its own category at SlidesCarnival, Presentations.ai, Gamma and Beautiful.ai. We only list the phrase. | Business plan page (#7). Add 4–6 real business-plan designs. |
| **Sales & Proposals (33)** | Proposals are separate at 6 competitors and include project, research and grant proposals. | Proposals page (#5) that cross-lists our 5 proposal designs and adds non-sales proposals. |
| **Reports & Analytics (13)** | Gamma Report has 114. SlidesCarnival has Report, Annual Report and Year in Review. Beautiful.ai has Reports & Reviews plus Board Report and Monthly Business Review. | One of the thinnest pages. Add annual report, year in review, monthly business review and project status report. |
| **Technology (13), Case Study (13), Team & HR (13)** | Beautiful.ai splits HR into Recruitment and Internal Comms. Gamma has Meeting. Plus AI has Onboarding and Job interview. Slidesgo nests Technology under Business. | Thin at 13. Team & HR could add recruitment, 30-60-90, employee handbook and training-calendar designs. |
| **Marketing (31)** | Slidesgo splits Social Media, Instagram, Newsletter and Campaign. Pitch, Beautiful.ai and Plus AI have Brand / Branding. | Fine on count. A Brand guidelines / brand book design or sub-page is the gap. |
| **Pitch (30), Product (21)** | Beautiful.ai has Product Launch and Investor Relations separately. | Fine. Investor-relations decks could sit under the Company profile page (#6). |
| **Morph (separate family)** | Only SlidesCarnival shows Morph as a collection. Animated is a style filter at SlidesCarnival and Canva. | A strength. Link it from a style "Animated" page (#9). |

## 6. Things I could not verify

- **Canva and Gamma** refused automated reading (403). Their lists come from search-result snippets and cached category pages. Gamma's counts may be out of date.
- **Google Slides' built-in gallery** comes from second-hand articles (Alphr, Yahoo Tech) of uncertain age.
- **Slidesgo's Diwali, Indian national day, wedding and birthday entries** were seen as individual themes. I did not see a holiday menu entry, because the menu I read did not show one.
- **The autocomplete probe** shows that phrases exist and how deep the completion list is. **It is not volume.** The `gl=in` and `gl=us` results were identical, so it gives no India-vs-US split.
- **Exact volumes** need Google Keyword Planner, as noted in KEYWORDS.md.
