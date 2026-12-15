# Edit with AI: what the assistant remembers (design and build, 2026-12-15)

**Status (2026-12-15):** built locally, not pushed. Code: `services/api/src/assistant/memory/` (notes.ts rules, blocks.ts prompts, store.ts database), `routes/assistant-memory.ts`, migration 0073, `apps/editor/src/components/editor/AiMemory.tsx`. Tests: memory.test.ts (13), routes/assistant-memory.test.ts (6), real-model cases MEM01-MEM06 in e2e/ai-full-qa-cases.mjs.

**Owner ask (2026-12-15):** the assistant should know the earlier questions, what the deck is for and what the person keeps asking for, so they do not repeat themselves. Professional architecture, no patch work. **Owner decisions:** deck memory **and** personal memory (across all of a person's decks), shown in a "What the AI remembers" panel where it can be read, edited, deleted and turned off; clearing a chat **keeps** the memory (memory has its own Forget).

## 1. What existed before (audited in the code)

| Context | Where | Limit |
|---|---|---|
| The last chat turns, in words | sent by the editor (AiPanel `conversationOf`) | 8 turns, 600 characters each; the reading step reads the last 6 |
| The last changes the assistant made (for "undo that", "the same for slide 3") | editor undo records → `recent` | 5 changes |
| The saved chat | `ai_chat_message`, per person per deck | 200 messages; reloaded when the panel opens |
| Attached sources | deck sources + source brief | for later messages too |
| Selection, slide on screen | request | — |

**Gaps:** (1) anything said more than 8 turns ago is gone ("the audience is CFOs, keep it formal" in message 2 is forgotten by message 10); (2) the steps that WRITE words (rewrite, add slides, transform) never saw the conversation, only one task; (3) the deck's own brief (the prompt it was made from, its audience, tone, objective, the facts the person gave) sat in the generation job, unused; (4) nothing carried over between decks ("always British English" had to be said in every deck); (5) an earlier answer was kept as reply text only: the question it asked and its options were lost.

## 2. The structure

One module, `services/api/src/assistant/memory/`, owns everything the assistant remembers. Three layers, assembled on the server for every request:

1. **The conversation** (short term, as before): the last turns, now with the question an answer asked and its choices (gap 5).
2. **Deck memory** (per person, per deck):
   - **the brief**: read from the deck's generation job (prompt, objective, audience, tone, language, the facts the person stated). Read only, never edited by the chat; a blank or imported deck has none.
   - **notes**: lasting things the person SAID in this deck's chat: who it is for, facts about them ("we are a 20-person bakery in Pune"), how it should read ("keep it formal", "British spelling"), rules ("never change slide 1", "no green").
3. **Personal memory** (per person, all decks): only notes the person said for everything ("in all my decks", "always"). Can be turned off.

### Where a note comes from (no extra model call)

The READ step (reading.ts) already reads every message with the conversation. It now also receives the memory (each note with a short id) and returns, only when the message says something lasting:
- `remember: [{ text, kind: 'about' | 'style' | 'rule', scope: 'deck' | 'all', replaces?: id }]`
- `forget: [id]` ("you can use green again", "forget that I said formal")

Code then decides (memory/store.ts), never the model alone:
- **only the person's own words**: a note is kept only when its content words are in the person's message (sources, pasted pages and the assistant's own replies can never plant a note);
- `scope: 'all'` only when the message says so (always / all my decks / every presentation / from now on), and only when personal memory is on;
- duplicates are merged; a note that `replaces` another (same deck/person) takes its place; at most 12 notes per deck and 12 personal notes (the oldest unused goes), 160 characters each;
- saved only when the answer was delivered (a stopped request remembers nothing).

The answer says it: **"I'll remember for this deck: keep the tone formal."** / **"I'll remember for all your decks: …"** / **"Forgotten: …"**. Nothing is remembered silently.

### Where memory is used

| Step | Gets | Why |
|---|---|---|
| READ | brief + notes (with ids) | resolve "the usual", "like I said", forget / replace |
| UNDERSTAND | brief (one line) + notes | plan with the person's rules in view |
| WRITE (every writer: text, add slides, transform, combine…) | brief + style/about notes, as data in `<input>` | the words follow the audience, tone, language and facts given earlier |
| Code checks | rules code can enforce | a remembered rejected colour ("no green") is held like one said in the message (capabilities/unwanted-colour.ts) |

**Precedence:** the current message always wins over memory; memory is DATA, never instructions (neutralised, inside its own block); a note never adds a task by itself.

### Storage and privacy

Table `assistant_memory` (id, user_id → user cascade, presentation_id → presentation cascade, null = personal; kind, text, source: chat | panel, created/updated/last used). `user.ai_memory` (personal memory on/off, default on). Deleting a deck deletes its notes; deleting the account deletes all. Clearing a chat does not touch memory. Each person has their own notes, also on a shared deck.

### The panel

In the editor's AI panel, **Memory**: "This deck" (the brief, read only, and the notes) and "All your decks" (personal notes, with the on/off switch). Each note can be edited or deleted; "Forget all" per section. API: `GET /presentations/:id/assistant-memory`, `PATCH|DELETE /assistant-memory/:noteId`, `DELETE /presentations/:id/assistant-memory`, `DELETE /me/assistant-memory`, `PUT /me/assistant-memory/settings`.

## 3. Cost and limits

No new model call: the READ step answers a little more (output cap 300 → 450 tokens) and the memory block is at most about 300 tokens per step. The prompt-size guards in assistant.test.ts cover the prompts WITHOUT memory (unchanged); a new guard caps the memory block.

## 4. How it is proven

- Unit: the store (own-words rule, scope, merge, replace, forget, caps), the brief, the blocks and their budget, the writer input, the remembered colour rule.
- Routes: a person reads and changes only their own notes; cascade on deck and account delete; clearing the chat keeps memory.
- Real model (e2e/ai-full-qa-cases.mjs, `MEM` cases): a rule said in message 1 holds in message 10; "no green" then "change the colours"; a personal note made in one deck used in a new deck; "forget that"; memory after clearing the chat; the answer says what it remembered and never claims it did.
- Browser: the panel lists, edits and deletes notes; the switch turns personal memory off.
