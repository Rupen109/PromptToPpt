# Slide backgrounds: one engine for every change

Written 2026-12-03. This covers changing what is behind a slide: colour, gradient, picture, overlay, pattern, blur and reset.
Cutting the background out of a photo is a different feature; see `REMOVE_BACKGROUND.md`.

## The rule

Every background change goes through **one engine**: `applyBackground(doc, slideId, op)` in `apps/editor/src/editor/background.ts`. It is used by:

- the Background menu,
- the colour pickers in the slide rail and the Style drawer,
- the picture library and uploads,
- "Use on this section" and "Use on all slides",
- the AI assistant.

The engine **reads what is behind the slide first**, then does one of three things:

| The request | What happens |
|---|---|
| The background kind changes (picture → colour, picture → gradient, gradient → picture, colour → anything) | **Replace.** The old background goes, together with its overlay. On a designed picture slide (title, section, thank-you, quote, big number), the layout's own wash (the "scrim") goes with the picture, and the text gets the design's colours back. |
| The kind stays the same (new colour, new gradient colours, new picture) | **Update.** A new gradient keeps its direction and radial/linear style unless the request names them. A new picture keeps its blur and overlay. |
| An effect (overlay, darker/lighter, direction, picture fit or position, blur, pattern) | **Add on top / change in place.** It is never a second layer. An overlay that is already there is changed, not stacked. A designed slide's scrim *is* its overlay. |

It never touches text, charts, tables, pictures, shapes or ornaments on the slide.

A change that would change nothing records nothing: the engine tries it on a copy first, and if the slide comes out identical there is no undo step. Each call is one undo step for its caller. Undo and redo use the store's exact patches.

## What "behind the slide" means

The reader is `backgroundState()` in `packages/theme/src/background-state.ts`. The editor, the assistant and the answer check all use this same reader. Besides `slide.background`, it recognises two things that are drawn as elements but act as the background:

- **Layout scrim.** On a designed picture slide, a decorative, see-through shape covering the whole slide. It is the picture's overlay, so "change the overlay" changes this element and does not add another.
- **Cover panel.** In some templates, the lowest full-slide, opaque, plain rectangle (for example `pitch-founder-memo`, slide 2). It is what people see as the background. A new background replaces it, and "darker" darkens it.

## The background record

These are the fields in `packages/validation/src/presentation.ts`. The ones added in this change are `overlay`, `fit` and `focus`.

| Field | Meaning |
|---|---|
| `overlay {color, opacity 0.05–0.95}` | A wash over a picture or gradient. Not allowed on a plain colour; there the answer is a darker or lighter colour. |
| `fit: 'cover' \| 'contain'` | The picture fills the slide, or is shown whole. |
| `focus {x, y}` | Which part of the picture stays in view (0–1). |

The rest of the system treats these fields as follows:

- **Screen.** `SlideBackground` in `packages/ui/src/SlideCanvas.tsx` draws them for the editor, thumbnails, slideshow, share page, and the PDF/PNG/HTML export.
- **PowerPoint export.** `services/api/src/export/pptx.ts` and `picture-bake.ts` draw the overlay, fit and focus into the background picture exactly as the browser CSS does. A gradient with an overlay becomes one picture.
- **Readability.** The checker (`slideBg` in `packages/theme/src/validate.ts`) blends the overlay in. For a picture it assumes the worst case: a white photo under a dark overlay, a black photo under a light one.

## Operations (`BackgroundOp`, `packages/validation/src/background-ops.ts`)

| Op | Effect |
|---|---|
| `color` | Replace with a plain colour |
| `gradient` | Replace with a gradient, or update the current one |
| `gradient_angle` | Turn the current gradient |
| `image` | Replace with a picture, or update the current one |
| `image_fit` | Fill or whole; which part stays in view |
| `overlay` | Add an overlay, or change the one that is there |
| `overlay_off` | Remove the overlay |
| `adjust` | `darker`, `lighter`, `more_vivid` or `subtler`, worked out from the background as it is. A colour or gradient stays in its own colour family; a picture gets or changes its overlay. |
| `blur` | Soften the picture |
| `pattern` | Add or remove a pattern |
| `reset` | Back to the design's own background (`commands.ts` `backToDeckBackground`). A designed slide is drawn again by its layout, so a blue cover is blue again, not white. A slide that already shows its design's background is left as it is. |
| `copy` | Copy another slide's background, including overlay, fit and focus |

**Refusals come from one rule:** `backgroundRefusal()` in `background-state.ts`. Each refusal says why, for example: "A plain colour has nothing under it to cover…", "This slide has no gradient background to turn", "This background has no overlay to take off". A locked slide is refused too.

## AI assistant

**What it understands.** The `background` family's values in `services/api/src/assistant/understand.ts`:

| Value | Options |
|---|---|
| `overlay` | dark, light, none |
| `overlayPercent` | 5–95 |
| `adjust` | darker, lighter, more_vivid, subtler |
| `direction` | a gradient's direction |
| `fit` | fill, whole |
| `position` | which part of the picture stays in view |
| `reset` | back to the design's own background |

These sit alongside the existing colour, gradient, blur, pattern and copy values.

**What it sends.** The capability (`capabilities/look.ts`) turns these values into `slideOps.backgroundOps`, and the editor applies them through the same engine. A request the slide cannot take as it is gets refused before anything is promised, using the same `backgroundRefusal` rule. That includes a later part of the same request (for example a colour and then an overlay).

**How it is checked.**

- Each op becomes a `background_op` expectation, evaluated with `backgroundOpHolds()` on the deck afterwards.
- "Darker" and "lighter" are checked against the background's tone before the change.
- A slide that already looked as asked is reported as "already had that background".
- The reply's sentences come from the checks (`claims.ts`), for example "Put a dark overlay at 50% over the background of slide 2".

**What it sees.** The deck summary shows each slide's background with its details, for example `bg picture (dark overlay 45%)`. That is how "make that overlay stronger" is understood.

## Tests

| Where | What it proves |
|---|---|
| `apps/editor/src/editor/background.test.ts` | The engine against the spec's test matrix (A–G): replace/update/add per kind, scrim and cover panel, overlay changed not stacked, reset to the designed colour, foreground objects untouched by every op, exact undo/redo, no-op records nothing, refusals, darker/lighter, copy, schema-valid result |
| `services/api/src/assistant/scenarios.ts` (`bg-*`), run by `apps/editor/tests/assist-scenarios.test.ts` | 14 assistant scenarios, from intent to capability to editor to check to reply |
| `services/api/src/export/picture-bake.test.ts`, `pptx-picture.test.ts` | PowerPoint export: overlay strength, whole vs fill, focus, a gradient plus overlay as one picture |
| `e2e/suites/125-background-engine.mjs` | Real browser, no AI: the Background menu's overlay, strength, fit, position, one-step undo, replace, direction and reset, judged on the saved deck |
| `e2e/suites/126-ai-background.mjs` | **Real model:** overlay, "make that overlay stronger", gradient direction, darker, the plain-colour refusal, reset |

Checked by hand on 2026-12-03: a .pptx with a picture plus dark overlay, a picture shown whole plus light overlay, and a gradient plus overlay opened in Microsoft PowerPoint with no "Repaired" notice.
