# How SlidesDone's AI engine builds a deck: one real run, stage by stage

Written 2026-12-23 for the owner, to read later. Everything below is from a **real run** of the real generation code, not a description from memory: every model call was recorded, and every stage's stored output was read back from the database.

The prompt (exactly as typed):

> Create a 10-slide presentation on Artificial Intelligence, covering its introduction, history, applications, advantages, disadvantages, and future scope. Use simple English and relevant visuals

---

## 1. The short answers

| Question | Answer |
|---|---|
| What language is the engine in? | **TypeScript on Node.js.** The web server is Hono, data shapes are checked with Zod, the database is Postgres through Drizzle. No Python. The AI models (Gemini, with a backup provider) are called over their web APIs, so Python is not needed. |
| Where is the code? | `services/api/src/generation/` (the pipeline), `services/api/src/ai/` (prompts and the rules the AI is given), `packages/ai/` (the gateway that calls the models), `packages/theme/` (templates and the layout engine), `packages/validation/` (the data shapes). |
| Is it a big if / else if chain? | **No.** The AI chooses *within a fixed menu* (the list of layouts, the shortlist of templates). Plain code then enforces the rules the AI must not break, and does the final placing of every box. See section 4. |
| How are "cover everything" and "simple English" handled? | They become **data**, not hopes: the first AI call turns them into a checked JSON record (`requiredSections`, `facts`, tone). Every later prompt receives that record. Code then checks the result against it. |

---

## 2. The run: conditions you should know

- Date: 2026-12-23. Account: a throwaway test user on the **Pro** plan, in the local development database only (nothing touched the live site).
- Model: Gemini through the **free** AI Studio keys (as you asked for tests). The free keys' daily quota for the main model (`gemini-3.6-flash`) was **already used up** that day, so the gateway did what it is built to do: it fell back to the lighter `gemini-3.1-flash-lite` for the slide text. That is why the run took **65 seconds**. Two calls sat in a quota wait (design pick and outline took ~60 s each, in parallel). The calls that did not wait took **1 to 3 seconds each**.
- The job's model tier was `starter` (the cheap model that the free-key setup picks), so the **second-model critic did not run** in this run. It runs on higher tiers.
- No AI-generated images: the pictures are stock photos from Unsplash (as per your picture policy).
- It followed what the create screen does: first the "analyze" call, then the job with that analysis and the suggested length.

Result: job **completed**, 10 slides, 0 validation errors, 3 warnings, 5 of 5 pictures placed, 6 model calls (plus the analysis).

---

## 3. The stages, with the real data

Colour key in the table: **AI** = a model call, **CODE** = plain program logic (free, predictable, tested).

| # | Stage | Who | What it did here | Time |
|---|---|---|---|---|
| 0 | Job created | CODE | Checks plan and limits, reserves credits (30), saves a job row. A worker picks it up. Every stage below saves a checkpoint, so a crash resumes instead of paying twice. | |
| 1 | Analyse the prompt | **AI** (cheap) | Turns the sentence into a JSON record. | 2.4 s |
| 2 | Slide count | CODE | 10 asked, 10 allowed on the plan, so 10. | |
| 3 | Pick the template | CODE + **AI** | Code builds a shortlist; one small AI call picks from it. | 62 s (quota wait) |
| 4 | Outline | **AI** | The slide-by-slide plan, with a layout per slide. | 57 s (quota wait) |
| 5 | Outline clean-up | CODE | Enforces the rules the AI must not break. | instant |
| 6 | Slide text | **AI**, 3 batches in parallel | Writes each slide's words in the shape its layout needs. | 1.7 to 3 s each |
| 7 | Quality gate | CODE | Looks for invented numbers, sample leftovers, empty slides, missing topics. | instant |
| 8 | Pictures | CODE | Stock-photo search for each picture slot, started while the text was still being written. | |
| 9 | Layout and validation | CODE | The layout engine draws every slide; a validator checks overflow, tiny type, picture shape. | instant |
| 10 | Save | CODE | The finished deck is written over the placeholder deck the person has been watching fill up. | |

### Stage 1: analysis (the AI turns your sentence into data)

The model is told to answer only in JSON of a fixed shape (the system prompt is about 4,300 characters; your text is wrapped in `<user_request>` tags and "neutralised" so a prompt cannot give the AI orders). It returned:

```json
{
  "topic": "Artificial Intelligence",
  "language": "en",
  "slideCount": 10,
  "requiredSections": ["Introduction", "History", "Applications", "Advantages", "Disadvantages", "Future Scope"],
  "category": "education",
  "facts": ["10-slide presentation", "Topic is Artificial Intelligence",
            "Cover introduction, history, applications, advantages, disadvantages, and future scope",
            "Use simple English", "Include relevant visuals"],
  "palette": { "primary": "#3F51B5", "accent": "#00BCD4" },
  "specificity": "detailed",
  "missing": ["audience", "objective", "duration", "tone"]
}
```

Read this carefully, because everything after depends on it:
- **"Cover everything"** became `requiredSections`, six named sections. They are passed to every later call as `mustCover`.
- **"Simple English"** did **not** become a `tone` field (it is in `missing`). It only travelled as a *fact* string. So simple English is carried by the AI reading `facts` and the original request, not by a dedicated switch. (See finding F4.)
- **The category** (`education`) is what chooses the story arc and the template shortlist.
- The JSON is validated against a Zod schema (`promptAnalysisSchema`). A wrong shape is rejected and retried, never passed on.

### Stage 3: choosing the template (not an if/else)

1. **Code** takes the `education` category and lists its templates (about 30), dropping premium ones if the plan does not allow them (Pro does).
2. **One small AI call** gets the topic, your request and that list (name, one-line tagline, light or dark, fonts) and must answer `{designId, reason}`.
3. **Code** checks the answer is really on the list. If it is not, or the call fails, a stable hash of the request picks one instead, so this step can never block a deck.

Answer: `education-science-lab` (dark, IBM Plex Sans), reason: "a structured, technical aesthetic that complements the complex and analytical nature of artificial intelligence". Colours then come from the topic palette in stage 1 (`#3F51B5` / `#00BCD4`).

### Stage 4: the outline, and how layouts are chosen

The system prompt (about 4,300 characters) gives the AI:
- the **menu**: the list of allowed layouts (title, agenda, split-image-text, timeline, pillars, comparison, matrix, title-body, thank-you, and others);
- the **rules**: first slide is a title, last is a thank-you, never the same layout more than twice in a row, pick the layout that matches the *shape* of the content (a sequence is a timeline, two options a comparison, 3 to 4 ideas pillars), make it visual, follow the story arc for the category, and *"Every item in params.mustCover must appear as a slide or inside one"*;
- for pictures: an `imageIntent` (what to show) and an `imageQuery` (2 to 4 plain words to type into a stock-photo search).

The user part of the call was only the params block (topic, count, language, `mustCover`) and your sentence. No numbers were supplied in your request, so the prompt also said *do not use chart, metrics, big-number, case-study or pricing*.

What the AI returned (raw):

| # | Layout the AI chose | Title |
|---|---|---|
| 1 | title | Artificial Intelligence: Past, Present, and Future |
| 2 | agenda | Overview of Today's Journey |
| 3 | split-image-text | What Is Artificial Intelligence? |
| 4 | timeline | The Evolution of AI Technology |
| 5 | pillars | Key Applications in Daily Life |
| 6 | title-body | Major Advantages of AI Systems |
| 7 | comparison | Current Challenges and Disadvantages |
| 8 | matrix | Comparing Human Intelligence and Artificial Intelligence |
| 9 | split-image-text | The Future Scope of Artificial Intelligence |
| 10 | thank-you | Summary and Final Thoughts |

The AI picked history as a **timeline**, applications as **pillars**, disadvantages as a **comparison**. That is the model matching content shape to layout from the menu, not code guessing.

### Stage 5: what the code changed in the outline

The stored outline differs from the raw answer in exactly one place: **slide 6 changed from `title-body` to `split-image-text`.** That is the "decks are photo-led" rule in `sanitizeOutline` (`generation/policy.ts`): a 10-slide deck should carry several picture slides, so code turned one plain text slide into a picture-plus-text slide. The same function also forces slide 1 to be a title and the last slide a thank-you, trims or pads to the exact count, and blocks numeric layouts when no numbers were given. Here the AI had already obeyed those, so only the picture rule acted.

### Stage 6: slide text

Three calls ran in parallel with 2, 4 and 4 slides (the first batch is small so the first real text appears fast). Each call got **only its own slides** from the outline plus the shared `facts` and `mustCover`, never other batches' text, so the batches are independent. The prompt carries a size budget (titles at most 8 words, 3 to 5 bullets of at most 12 words) and grounding rules. The answer must match a **per-layout schema** (a timeline needs `steps` with `label` and `detail`; a comparison needs `left` and `right`; and so on). Example, the history slide exactly as returned:

```json
{ "layout": "timeline", "title": "The Evolution of AI Technology",
  "steps": [
    { "label": "Early Foundations",   "detail": "Development of logical reasoning machines and foundational mathematical theories." },
    { "label": "The First Wave",      "detail": "Initial enthusiasm for rule-based computer programs and basic logic." },
    { "label": "AI Winters",          "detail": "Periods marked by reduced research funding and slowed academic progress." },
    { "label": "Modern Renaissance",  "detail": "Breakthroughs in deep learning driven by big data and fast processors." } ],
  "speakerNotes": "AI has a long history, starting with early theories about logic. ..." }
```

Every slide also got speaker notes. The 10 stored slides were identical to what the AI returned (the code's sanitiser changed nothing this time).

### Stage 7: the quality gate (code, not a prompt)

`generation/quality.ts` reads every string on every slide (speaker notes included) and checks:
1. **Invented numbers**: any figure not in your request or sources (small numbers up to 12 count as structure). None found.
2. **Sample leftovers**: words from our own sample decks ("Northwind" and so on). None.
3. **Empty slides, duplicate titles.** None.
4. **Missing topics**: each `requiredSections` and `facts` entry must have at least half its words somewhere in the deck.

It reported two "missing topic" issues: **"Introduction"** and **"Include relevant visuals"**. Both are **false alarms** (see F2). Because they belong to the whole deck rather than one slide, the repair step does not act on them; they only lowered the deck's "completeness" score to 96. If a real problem had been found on a slide, the engine would have rewritten that slide once with the exact problem named, and as a last step would have removed any still-invented number in code.

### Stage 8 and 9: pictures, layout, validation

- Five picture slots (slides 1, 3, 6, 9, 10), each with its search words from the outline. Five Unsplash searches ran while the text was still being written; all five were placed.
- **The layout engine is plain code** (`packages/theme`, `composeDeck`): given a slide's content and the template design it draws the shapes and text boxes at exact positions. The AI never positions anything. Each slide came out with 46 to 64 drawn shapes (the template's decoration) plus its text boxes and picture.
- The validator found **0 errors and 3 warnings**: an `image_ratio` warning on each of the three picture-plus-text slides (3, 6, 9): the stock photo's shape does not exactly match the picture frame. The photo is cropped to fit; nothing is broken.
- If a slide had overflowed or needed type under 11 pt, its words would have been shortened by code and rechecked once.

### The model calls, as the ledger recorded them

| Call | Model | Result | Time | Tokens in / out |
|---|---|---|---|---|
| prompt_analysis | main | ok | 2.4 s | not recorded in the job ledger (it ran before the job) |
| design_pick | flash-lite | one timeout (60 s), retried, ok | 1.1 s on retry | 1,514 / 43 |
| outline_generation | main model | ok | 57 s (waited for quota) | 1,167 / 1,374 |
| slide_content, batch 1 | main model | refused: all 5 free keys resting | 0.2 s | none |
| slide_content, batches 1 to 3 | flash-lite (fallback) | ok | 1.7 s, 2.2 s, 2.7 s | 1,600 / 341; 1,846 / 585; 1,804 / 828 |

All provider costs were $0 (free keys). On the paid key the same run would cost a fraction of a cent per call.

---

## 4. Where the rules live (the three layers)

1. **The prompt** (`services/api/src/ai/prompts.ts` and `ai/instructions/index.ts`, one source of truth, versioned as `INSTRUCTIONS_VERSION = 2026-11-18.1`, stored with every deck's report). Story arcs per deck type, grounding rules ("never invent numbers, dates, names"), size budgets, design rules.
2. **The schema** (Zod, in `packages/validation`). The model must answer in an exact shape. A wrong layout name, a missing field or too many bullets is rejected, and the gateway retries with the reason.
3. **Code that does not trust the first two** (`generation/policy.ts`, `generation/quality.ts`, `packages/theme`). Whatever must never ship is enforced here: the first and last slide, picture share, the numeric-layout lock, invented numbers, sample leftovers, overflow.

Every model call goes through one **gateway** (`packages/ai/src/gateway.ts`): a key ring, a backup provider, per-stage time limits, retries, fallback to a lighter model, and a ledger row per call (tokens and cost). This run showed the fallback working.

Why this is the right shape: the AI is good at understanding language and writing; it is unreliable at obeying constraints. So the AI is used for the first and code for the second, and the code checks the AI at the seams.

---

## 5. Findings from this run (honest list)

**F1. History came out without dates.** The history slide has four stages ("Early Foundations", "The First Wave", "AI Winters", "Modern Renaissance") and **no years at all**; the rest of the deck has no dates either. This is the grounding rule working as written ("never invent numbers, percentages, dates"): you did not give any, so the model avoided them. The quality gate did not even need to strip anything. It is safe but vaguer than a person would expect from "history of AI". **Decision for you** (a product choice, not a bug): keep it as is. Recommended: do not loosen the rule (a confident wrong year is worse than a vague slide), but let people fix it the cheap way: write the dates you want in the prompt, or attach a source, and the engine uses them. A one-line hint on the create screen ("add dates or a source for a precise history") would remove the surprise.

**F2. The "missing topic" check gives false alarms.** *(FIXED 2026-12-23, not yet pushed: "Introduction"/"Conclusion"-type sections are covered by the deck's opening and closing slides; style wishes are kept out of `facts` by the analysis prompt and skipped by the gate as a second line; real missing sections and facts are still caught. Tests in `quality.test.ts`.)* It is a word-overlap check, not a meaning check. "Introduction" is not flagged as covered although slides 1 to 3 are the introduction (no slide uses the word). And "Include relevant visuals" is a *style instruction* that the analyser stored as a fact, so the gate demands it appear as content. No harm done here (slide-0 issues are not repaired), but it lowers the completeness score and, in another run, a false alarm could trigger an unnecessary rewrite. Structural fix, when you want it: keep instructions (style, length, visuals) out of `facts`, and check coverage against `requiredSections` only.

**F3. The "relevant visuals" part worked.** 5 of 10 slides carry a stock photo chosen from words the AI wrote for each slide (for example "futuristic smart city" on the Future Scope slide). The plan's "photo-led" rule also moved one extra slide to a picture layout.

**F4. "Simple English" is carried as a fact, not a setting.** *(FIXED 2026-12-23, not yet pushed: new analysis field `readingLevel` (`simple` / `advanced`, only when asked); the outline and slide writers get a plain-language rule, and the quality gate flags slide bodies with sentences over 24 words or a pile of 13-letter-plus words, which the one repair pass then rewrites. Checked on the real model with this exact prompt: `readingLevel: simple`.)* The analyser listed `tone` as missing and kept "Use simple English" as a plain fact. The slide text did read simply (short sentences, no jargon), but nothing in code would catch a deck written in complex English. If simple language should be a firm promise, it needs its own field in the analysis that the quality gate can check (for example reading level).

**F5. Layout choice was good.** Eight different layouts in ten slides, no layout three times in a row, and each matched its content (timeline for history, comparison for advantages against disadvantages).

**F6. Time.** 65 s here is almost entirely waiting for exhausted free-key quota. The calls that did not wait took 1 to 3 s. This run says nothing about the speed on the paid key.

**F7. The critic did not run** (starter tier in this setup). On the tiers where it runs, a second model reads the whole deck against your brief and its defects go through the same one-pass rewrite.

---

## 6. Is this professional and correct?

Yes. This is the standard production pattern for generating structured documents with models: staged calls with small inputs, schema-checked answers, deterministic code for anything that must be right, checkpoints for resume, one gateway for provider and cost control, a ledger for every call. The weak spots are the ones in section 5: a few checks are word-overlap rather than meaning (F2), some user wishes travel as prose instead of fields (F4), and a long list of rules in prompts and code needs upkeep as it grows.

Nothing was changed in the product for this document.

## 7. How this run was made (to repeat it)

A temporary script signed up a test user, set the plan, called the analyze endpoint and started the job exactly as the create screen does, ran the real worker function in-process, and wrapped the model gateway so every request and answer was recorded. Raw record: `/private/tmp/claude-502/s/217628608276/scratchpad/trace-ai-deck.json` (temporary; may be cleared). The script was kept outside the repository. Tell me if you want it kept as a tool (`services/api/scripts/`), and for a re-run on the paid key once its credit is topped up.
