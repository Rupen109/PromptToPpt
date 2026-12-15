# Edit with AI: replies in the person's language, the small gaps pack, the weekly chat review (design, 2026-12-15)

**Status (2026-12-15, late):** all three BUILT locally, not pushed; unit, route, scenario and browser checks pass; the real-model QA (cases L01-L15 for the reply language, GP01-GP05, HN17, HN18, HN40, R29) runs when the free keys reset. Code: `assistant/reply-language.ts` + `POST /presentations/:id/ai-assist/translate` + AiPanel `inTheirLanguage`; `slide.hidden` + `hide_slide` + presentedSlides; text `glow`; `planSourceLine` (`addText`); `planHierarchy` (polish focus); `qr_code` (`assistant/qr.ts`, qrcode-generator + sharp); `admin/assist-review.ts` + admin tab "Edit with AI review".

**Owner decision (2026-12-15):** build these three before the push (from docs/EDIT_WITH_AI_USERS_AND_PROMPTS.md §6). Each is held to the same bar as the rest of the assistant: the reply comes from the checks, never "Done" for something not done, the person's own words kept exactly.

## 1. Replies in the person's language

**Today:** the assistant understands any language (the read step restates it), and slide words follow the language asked, but every reply is English, because replies are built by code from the checks.

**Structure**
- **Which language:** the read step (already one call per message) also returns `language`, the ISO code of the message as typed. Romanized or mixed messages ("slide 3 thoda chhota karo") count as English: people who type that way read English replies. When the read step is skipped (slow key), code reads the script (Devanagari, Gujarati, Tamil, Telugu, Bengali, Kannada, Malayalam, Gurmukhi, Arabic, Hebrew, Cyrillic, Greek, Thai, Hangul, kana, Chinese characters). Only languages SlidesDone offers (`deckLanguage`) are used.
- **Where it is translated:** the editor builds the final words of an answer from the checks (claims.ts). For a non-English message it then sends exactly those lines to a new signed-in endpoint, `POST /presentations/:id/ai-assist/translate`, and shows the translation. A question's text and its button LABELS are translated; what a button sends back stays as it is (it is an instruction to the assistant).
- **Never shared:** replies hold the person's words and slide titles, so they never go to the site's public translation table. One fast model call per answer, nothing kept.
- **Kept exactly:** words in quotes, numbers, slide numbers, colour codes, names, web addresses. Code checks every translated line: the same digits and the same quoted words as the English line, or the English line is shown instead.
- **Never in the way:** a failed or slow translation shows the English answer. No credits.
- **Saved:** the chat keeps what was shown (translated) and the English original (so the assistant's own context stays exact).

**Proof:** unit tests (language detection, the line check, fallbacks), a route test (signed in only, no cache), real-model QA in Hindi, Gujarati, Spanish, Arabic, Japanese (the L cases also check the reply language).

## 2. The small gaps pack

| Item | How it works | Assistant | Proof |
|---|---|---|---|
| **Hide a slide** in Present | `slide.hidden` in the document. The slide strip shows it dimmed with an eye-off mark; "Hide slide / Show slide" in its menu. Present, the shared view, the PDF and picture exports skip it; the PowerPoint file marks it hidden (`show="0"`), as PowerPoint does. | "hide slide 4", "show slide 4 again" (out of the "cannot do" list), one Undo, checked on the saved deck | editor + export tests, scenario, real-model case |
| **A source line** under a chart or table | a small text box right under the object, its left edge and width, the deck's secondary text colour; the words are the person's own ("Source: Annual report 2025"). No room under it = said, nothing squeezed silently. | "add a source under the chart: Annual report 2025" | element-ops tests, scenario, real-model case |
| **Improve the hierarchy** of a slide | by code: the title clearly larger than the body (at least 1.6×) and bold; the body kept to one size; on a hand-arranged slide the same through its boxes. Already so = said. | "improve the hierarchy", "make the title stand out" | polish tests, the R29 case |
| **Glow text** | a third text shadow, `glow`: no offset, a soft coloured halo (the colour asked, else the accent). Drawn in the editor, Present, exports; in the PowerPoint file as its own glow effect. | "make the title glow", "neon glow in pink" (out of the "cannot do" list) | renderer + export tests, real-model case |
| **QR code** from a link | made by code from the address the person typed (never a model picture): a crisp image in the deck's text colour on white, placed like a picture (where asked, else the slide's free corner). The address must be in their message and a safe web address. | "add a QR code for https://slidesdone.app on the last slide" | unit (the code scans back to the same address), scenario, real-model case |

## 3. The weekly chat review (admin)

**What it is for:** turning real requests that were not fully met into catalogue examples, QA cases and the next features (the way the R cases were found).

**Structure**
- **Data:** what is already stored (`ai_chat_message`), no new collection. Each answer is paired with the message before it and classed by code: done, partly done, nothing needed, refused (can't), asked, failed.
- **Privacy:** admin only; the message text and the answer's first lines only, never the person's name, e-mail or the deck; the page says so.
- **Page:** a new admin tab "Edit with AI": totals and shares per class for the chosen days; per day; the most frequent unmet requests grouped (same words, numbers ignored) with a count and examples; the latest unmet ones; a CSV download for QA.
- **Proof:** route tests (admin only; classification; grouping; no personal data in the answer), UI check in a real browser.
