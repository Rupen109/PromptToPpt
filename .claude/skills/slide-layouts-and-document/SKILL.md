---
name: slide-layouts-and-document
description: The presentation document model, semantic slide content, deterministic layout engine and validators in SlidesDone — how to add a layout or element type, and how themes/aspect ratios/validation fit together. Use when changing slide rendering, layouts, themes, or the document schema.
---

# Document model & layout engine

- **Document** (`packages/validation/src/presentation.ts`): `Presentation { schemaVersion, theme, slides[], sources[] }`; slide = `{ id, layoutId, content?, elements[], speakerNotes, sources[], validation }`. Elements: text / image / shape / icon / chart / table / diagram, absolute coordinates in **canvas units** (`CANVAS`: 16:9 = 1920×1080, 4:3 = 1440×1080, 1:1 = 1080×1080).
- **Semantic content** (`slideContentSchema`, discriminated by `layout`): what the model writes. `composeSlide(content, theme, aspect)` (`packages/theme/src/layout.ts`) turns it into elements — pure/deterministic, text auto-fit via `text-metrics.ts`, card grids wrap on narrow canvases. The `content` is kept on the slide so layout swaps/theme changes re-run it without losing content.
- **Validators** (`validate.ts`): overflow estimate, WCAG contrast, tiny text, missing content, unresolved images, extreme image ratio, duplicate layouts (3 in a row), font fallback; `applyValidation()` writes status per slide; completeness score.
- **Themes** (`themes.ts`): 4 built-ins; every pair is contrast-checked by tests. Brand kit / per-slide overrides use `themeOverrides`.

## Add a layout
1. Add a variant to `slideContentSchema` (+ its id in `LAYOUT_IDS` if new). `GENERATABLE_LAYOUTS` derives automatically.
2. Draw it: a slide type with several compositions goes in `VARIANTS` (`packages/theme/src/layout/variants.ts`: a `default` that works on every aspect, others with `fits`); a single-composition type gets a `case` in `composeSlide`. Use `text()`, `shape()`, `grid()`, `hug()`; never magic-number the canvas — use `W/H/M`; fills that carry text go through `solid()`.
3. Add a worst-case sample (every field at its schema maximum, `at(n)`) to `packages/theme/src/samples.ts` — `theme.test.ts` and `variants.test.ts` compose **every layout/composition × every theme and design × every aspect ratio** and require zero overflow/contrast/off-slide errors.
4. Teach prompts (`ai/prompts.ts` `LAYOUT_SHAPES` + usage line), the number policy (`generation/policy.ts`: NUMERIC/DATA layouts, `condense`), the assistant's layout guidance, `mock-model.ts`, and the editor (`PLACEHOLDER` in commands.ts, `LAYOUT_LABEL` in SlideRail).

## Templates look different by composition
A design picks compositions per slide type with `style.layouts` (designs.ts row `style: { layouts: { metrics: 'rings' } }`) and can carry its own sample deck (`sample: true` → `templates/template-samples.ts`; `free: true` makes a later-round design free). See docs/TEMPLATE_REDESIGN_PLAN.md "Round 3".
5. Render support for any new element type in `apps/editor/src/components/slide/SlideCanvas.tsx` (and later the exporters).

## Rules
Models never output coordinates. Never store only HTML. Document changes by the editor go through commands/patches (undoable) — never mutate in place. Watermark is not part of the document.
