# Edit with AI: who asks what (by role, language and message size), and what to build next

**Owner ask (2026-12-15):** think as the people who use SlidesDone (CEO, CTO, employees, a pharma manager, students, consultants, marketing, sales…), list what each will ask the assistant, in their words and languages, including very long messages and requests that touch many slides and objects at once; test them; and list what we still miss to beat competitors. This file is the list; the QA cases are in `e2e/ai-full-qa-cases.mjs` (P = role, L = language, LM = long message, MX = mixed), results in `docs/EDIT_WITH_AI_PROMPT_COVERAGE.md`.

**Result (2026-12-16, local, real model):** every role, language, long-message, mixed and gaps-pack case passes (P 26, L 15, LM 5, MX 5, GP 5); details and what was fixed in `docs/EDIT_WITH_AI_PROMPT_COVERAGE.md` §4 round 4.

**How to read the status:** handled = done and checked by the QA; asked = a question first (by design); said = refused with the way forward; gap = not done today (in section 6).

## 1. People and what they ask

### CEO / founder (board updates, all-hands, investor decks)
- "Make this deck board-ready: tighter, more executive, max 12 slides" → transform (plan, then done)
- "Put the three numbers that matter on the cover: revenue ₹48 Cr, 32% growth, 120 clients" → text on slide 1
- "Turn slide 5 into one big number with a short line under it" → layout (big-number)
- "Add a slide on our 2027 priorities after the roadmap, three pillars" → add slide (pillars)
- "Make it look more premium / like a McKinsey deck" → design (template); a firm's own look is not copied
- "Cut the jargon on every slide" → text, all slides (plan)
- "Add an agenda slide after the title" → add slide
- "Use our brand colours and logo everywhere" → brand
- "Speaker notes for every slide, 30 seconds each" → notes (timed)
- "Which slide is weakest?" → review

### CTO / engineering lead (architecture, roadmap, tech strategy)
- "Make slide 4 an architecture diagram: web, API, database, queue" → layout (architecture)
- "Turn these milestones into a timeline: Q1 beta, Q2 launch, Q3 scale" → layout (timeline)
- "Add a comparison of AWS vs GCP vs Azure on a new slide" → table of words (new table slide)
- "Make the code font monospace on slide 6" → text style (font of one box)
- "Add a risks slide with mitigation for each" → add slide (two columns)
- "Make all the diagrams the same colour" → objects, every slide
- "Explain this slide in simpler words for non-technical people" → text (tone)

### Pharma / medical affairs / regulatory manager (product training, MSL decks, conference posters)
- "Add the dosing table from the attached PDF, page 12, exactly" → exact source text / table
- "Do not change any of the clinical numbers" → memory rule + the figure check (never invented)
- "Add a references slide at the end" → add slide (sources)
- "Add a disclaimer in the footer: For healthcare professionals only" → footer text
- "Make the safety information slide easier to read" → readability / polish
- "Highlight the primary endpoint result in the chart" → chart highlight
- "Translate the deck to German for the Berlin team" → translate (whole deck, plan)
- "Remove all product images on slides 6 to 9 (not approved yet)" → pictures off, range
- Must never: invent efficacy figures, change a number silently, use a picture of a real patient. (The figure check refuses numbers found nowhere; pictures come from licensed stock.)

### Sales (pitch, proposal, QBR)
- "Customise this deck for Acme Corp: their logo, their name on the cover" → brand from a file or website + text
- "Add a pricing slide with three plans: Basic ₹999, Pro ₹2,499, Enterprise custom" → add slide (pricing / table)
- "Add customer logos slide" → gap (a logo wall from the person's uploads): partly, with their pictures
- "Make the call-to-action slide stronger" → text (one slide)
- "Shorten the deck to 8 slides for a 10-minute call" → restructure (plan)
- "Add a case study slide: problem, solution, result 40% faster" → add slide (case study)

### Marketing (campaign plans, brand decks, reports)
- "Make it on-brand: our fonts Montserrat and Lato, colours #E4572E and #17BEBB" → brand / palette / fonts
- "Add a chart of monthly leads: Jan 120, Feb 150, Mar 210" → chart from typed data
- "Make the title slide more eye-catching" → design / polish
- "Add icons to the channel slide" → icons
- "Replace all photos with ones of young professionals in India" → picture refresh (deck-wide)
- "Animate the stats one by one" → animations, in order
- "Make a version for Instagram (square)" → gap (another aspect ratio from chat)

### Consultant (IT services, Big Four, strategy)
- "Make every slide's title an action title (a full sentence with the takeaway)" → text, all slides (plan)
- "Add a 2x2 matrix: impact vs effort with these 6 initiatives" → layout (matrix)
- "Add an executive summary slide after the cover" → add slide
- "Number the slides and add 'Confidential' in the footer" → footer
- "Make slides 3 to 7 consistent: same layout" → layout, range
- "Add sources under the charts" → gap (a source line under a chart; today: notes or a text box)
- "Turn the recommendations into a roadmap" → layout (roadmap)

### Employee / manager (status updates, team meetings, training)
- "Update the dates on the timeline to January 2027" → text (exact words)
- "Add a thank you slide" → add slide
- "Make the text bigger, people at the back can't read it" → text size, every slide
- "Fix the spelling" → text (grammar)
- "Make it dark for the meeting room projector" → palette
- "Add a slide with my team: 5 names and roles" → add slide (team)

### HR / L&D trainer
- "Add a quiz slide after each section" → add slides (spread); live voting is said as not possible
- "Make the training deck friendlier" → tone
- "Add a section divider before each module" → restructure (sections)
- "Add speaker notes with what to say" → notes

### Finance / CFO office
- "Make a table of Q1 to Q4 revenue and margin from the attached Excel" → table from the attached file
- "Show the growth as a bar chart, highlight the best quarter" → chart + highlight
- "Format the numbers as ₹ lakhs" → table number format (INR)
- "Never round the numbers" → memory rule

### Teacher / professor
- "Make it suitable for class 8 students" → tone / audience
- "Add a summary slide with 5 key points at the end" → add slide
- "Add questions for students on the last slide" → text
- "Translate to Hindi" / "Gujarati mein karo" → translate
- "Add a picture of the water cycle to slide 3" → picture

### Student (college project, viva)
- "Make my project look professional" → design / polish (plan)
- "Add references" → add slide
- "Reduce the text, my professor said too much text" → crowded = shorter
- "Add my name, roll number and college on the first slide" → text on slide 1
- "Make a conclusion slide" → add slide
- "Can you make it in 10 slides" → restructure (plan)

### Startup founder (pitch)
- "Turn this into an investor pitch deck: problem, solution, market, traction, team, ask" → transform (pitch structure, plan)
- "Our ask is ₹5 Cr for 10%, add it" → text (their own figures)
- "Add a market size slide: TAM ₹50,000 Cr, SAM ₹8,000 Cr, SOM ₹400 Cr" → figure cards / metrics
- "Make the competition slide a comparison table" → layout

## 2. Languages

People type in their own language, in Roman script (Hinglish), or a mix. What must hold: the request is understood; words put ON the slides are in the language the person asks for (or the deck's language); colour, number and name words they type are kept exactly; nothing in another script is ever "translated" into a different meaning.

| Language | Typical messages |
|---|---|
| Hindi (Devanagari) | "स्लाइड 3 को छोटा करो", "पूरे डेक का रंग नीला करो", "आखिर में धन्यवाद स्लाइड जोड़ो" |
| Hinglish | "slide 3 thoda chhota karo", "background dark kar do", "isme ek chart daalo sales ka: jan 10, feb 12" |
| Gujarati | "સ્લાઇડ 2 નું લખાણ ટૂંકું કરો", "થીમ ડાર્ક કરો" |
| Marathi | "स्लाइड 4 चे शीर्षक मोठे करा" |
| Tamil | "ஸ்லைடு 2 ஐ சுருக்கவும்" |
| Telugu / Bengali / Kannada | short edits, translation of the deck |
| Spanish | "haz la diapositiva 3 más corta", "cambia el fondo a azul oscuro" |
| French | "ajoute une diapositive de remerciement à la fin" |
| German | "übersetze die Präsentation ins Deutsche" |
| Portuguese | "deixe o tema escuro" |
| Arabic (right to left) | "اجعل الشريحة الثالثة أقصر" |
| Japanese / Chinese | "スライド2を短くして", "把第三张幻灯片改短一点" |
| Mixed | "make slide 2 shorter aur background blue kar do" |

## 3. Long messages

| Kind | What must happen |
|---|---|
| Over 4,000 characters | the box stops at the limit; a long paste offers to attach it as a source (read in full); the server refuses with a plain sentence. Never a crash or a cut-off message sent silently |
| A long brief with ONE request ("rewrite the deck for… [800 words of context]") | read whole; one plan; the context used by the writers |
| 10 to 15 separate requests in one message | every request read; up to 10 done now (or shown as a plan); the rest named and offered as one button ("do the rest"); none dropped in silence |
| A numbered list ("1. … 2. … 3. …") | the same, in that order |
| A long message mixing a question and edits | the edits done, the question answered or said |
| Pasted notes + "make slides from this" | read as the person's material; slides made from it, nothing invented |

## 4. Requests that mix many slides and objects

- "On slides 2 to 5 make the titles blue, the body text 20 pt, and add a fade transition; on slide 6 move the chart left and add a title above it"
- "Make every picture round, every title bold, and remove the footer on the cover"
- "Swap slides 3 and 5, then make the new slide 3 a timeline and add a thank-you slide"
- "Change the theme to dark, keep slide 1 light, and make the logo bigger" (slide 1 stays light since 2026-12-18; the logo part is said as not possible)
- "Add icons to the points on slides 2, 4 and 6 and animate them one after another"

## 5. What every answer must satisfy (the bar, whatever the request)

1. Done only when done (checked on the saved deck); partly done names the part; never a nearby action instead.
2. A question only when acting could do something very different from what was meant; never for something that has one obvious reading.
3. The person's own words, numbers, names and colours kept exactly.
4. Long, mixed or foreign-language messages: every part accounted for.
5. Reasonable speed: a simple edit in seconds; a long message shows its progress (it does: "Working on change 3 of 10").

## 6. What we still miss (to beat competitors), in order of value

**Built 2026-12-15 (owner-approved):** #1 answers in the person's language, #2 the weekly chat review, #3 hide a slide, #5 a source line, #7 improve the hierarchy, #8 QR code, #9 glow text. Still open: #4 another size from the chat, #6 logo wall, #10 numbering separate boxes, #11 email from the chat, #12 compliance mode.

| # | Missing | Who needs it | Effort |
|---|---|---|---|
| 1 | **Answers in the person's language** (today every reply is English; the slides already follow the language asked) | everyone outside English, most of India | medium: translate the code-built reply with the site's existing translator, cached |
| 2 | **A weekly review of real chats** that were refused, asked, partly done or failed, turned into catalogue examples, tests and the next features | product quality | small (admin view over data already stored) |
| 3 | **Hide a slide** in Present without deleting it | everyone used to PowerPoint | small |
| 4 | **Another size from the chat** ("make a square version for Instagram", "make it 4:3") | marketing, social | medium |
| 5 | **A source line under a chart or table** ("Source: Company annual report 2025") | consultants, finance, pharma | small |
| 6 | **Logo wall** from the person's own uploads ("add our customer logos") | sales, founders | small |
| 7 | **"Improve the hierarchy"** of a designed slide (title stands out from the body) | everyone | small |
| 8 | **QR code from a link** | events, marketing | small |
| 9 | **Glow text** (a soft coloured shadow) | marketing | small |
| 10 | **Numbering points that are separate boxes** | consultants | medium |
| 11 | **Email the deck from the chat** (today: Share / invite) | sales | small |
| 12 | **Compliance mode** for regulated decks (pharma, finance): a saved rule that no number, claim or picture changes without being asked | pharma, finance | medium (memory rules already hold "never change the numbers" in the figure check) |
