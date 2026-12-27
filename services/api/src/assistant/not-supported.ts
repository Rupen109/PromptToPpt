import { APP_REQUESTS, appRequestLabels } from './app-requests.ts'

/**
 * What the assistant does NOT do, in one place: the model's own instructions ("put these in unsupported"), the answer to "what can you do?" and the way a refusal is worded all read THIS list, so
 * none of them can drift from what is really built (a stale line here once made the model call working features unsupported). Two kinds, said differently to the person:
 * - NOT_YET: could come later (it needs an editor feature, or has not been built).
 * - NEVER: a decision, not a gap: SlidesDone does not offer it, and the person is told what to do instead.
 */
/** `objects`: it is about an OBJECT on a slide. Those are refused in the second step (which has the full list of object operations and a task to refuse), never in the first, where a model that sees them also flags requests it is already doing. */
export interface Unsupported { /** a short word the model copies (long wording is not copied reliably) */ id: string; label: string; instead: string; objects?: true; /** found by a word rule in code (pipeline.ts wordsDecide), so never listed to the model (its prompt stays small) */ byCode?: true }

export const NEVER: Unsupported[] = [
  { id: 'video', label: 'video', instead: 'video is not supported in SlidesDone presentations' },
  // (HN10, 2026-12-16: "add an animated GIF of a dancing cat" added a still picture and said Done) found by code (pipeline.ts gifIsStill), never listed to the model
  { id: 'gif', label: 'animated GIFs', instead: 'moving pictures are not supported in SlidesDone presentations; I can add a still picture instead (say "add a photo of …")', byCode: true },
  // (owner QA 2026-12-15, HN cases: each of these was "done" as something nearby, a speaker-notes plan, a new slide, a shadow, or "already like that")
  // ("make my deck ready for printing" was planned as eleven object changes and answered "Done", E34 2026-12-21) found by code (pipeline.ts printIsNotAnEdit), never listed to the model
  // (a glow on a PICTURE: suite 170 G14, 2026-12-21) found by code (pipeline.ts pictureGlowIsNotYet), never listed to the model
  { id: 'picture_glow', label: 'a glow on a picture', instead: 'a glow is only available on words; a picture can have a soft or strong shadow, a border or rounded corners, so say which you would like', byCode: true },
  // (3D: suite 171 H3, 2026-12-21: the deck was animated with a zoom while the cubes were said to be unavailable) found by code (pipeline.ts threeDIsNotYet)
  // (a font for ONE slide or object: suite 174 G11, 2026-12-22) found by code (pipeline.ts fontIsDeckWide), never listed to the model
  { id: 'font_per_object', label: 'a font for one slide or object', instead: 'fonts are chosen for the whole deck, one for headings and one for body text, not for one slide or object: say "change the heading font to Georgia" and every title changes', byCode: true },
  // (glitter, sparkles, confetti as an animation: suite 174 H2, 2026-12-22) found by code (pipeline.ts particlesAreNotYet), never listed to the model
  { id: 'particles', label: 'glitter, sparkle or confetti effects', instead: 'objects can pulse, blink, spin, grow, shake, change colour, pop in or follow a path, so say which you would like', byCode: true },
  { id: 'three_d', label: '3D decks, cubes and rotating 3D effects', instead: 'a slide can arrive with fade, slide, zoom, push, wipe or morph, and objects can fly, spin, grow or follow a path', byCode: true },
  { id: 'print', label: 'a print-ready version', instead: 'printing is done from the downloaded PDF, so download the deck as a PDF and print that; if you want to save ink I can switch the deck to a light background', byCode: true },
  { id: 'audio', label: 'music, voice-over, sound', instead: 'SlidesDone decks are silent; I can write what to say in the speaker notes' },
  { id: 'audience', label: 'polls, voting or captions during the show', instead: 'nothing on a slide changes while you present; I can add a slide with a question and its answers' },
  // (icons and stickers are supported now: family icons, docs/ICONS.md; this line once refused every icon request)
  // (cropping a picture to a shape, a side or its subject is supported now: element op crop)
  // (a chart's colours, legend, trend line and the figures on it are supported now: element op chart_style)
]

export const NOT_YET: Unsupported[] = [
  // (a shadow on a shape or on text is supported now: shape_style.shadow, text_style.shadow; this line once made the model refuse them)
  // the company logo is drawn by the layout engine along the bottom of every slide (theme.brand.logo: a picture, its shape, left / centre / right): not these
  { id: 'logo', label: 'logo bigger, smaller, at the top, animated or a 2nd version', instead: 'the logo is one picture along the bottom of every slide: I can put it at the left, centre or right, or take it off (to change the picture itself, edit your brand kit in the Brand tab)' },
  // (a slide light while the deck is dark, or the other way, is supported now: the slide_mode task, 2026-12-18)
  { id: 'transition_3d', label: '3D cube or flip transitions', instead: 'a slide can arrive with fade, slide, zoom, push, wipe or morph' },
  // ("hide the axis" was planned as empty axis titles and answered "already is like that", fresh prompts 2026-12-24)
  { id: 'chart_axis', label: 'hide or change a chart axis line, its numbers or the grid lines', instead: 'I can show the figures on the bars, change the legend, or add and remove the axis titles', objects: true },
  { id: 'count_up', label: 'a number that counts up', instead: 'a number can fade, zoom, bounce or pulse when it appears, so say which you would like', objects: true },
  { id: 'hand_path', label: 'draw a motion path by hand', instead: 'draw it in the Animation pane (I can add a line, arc, turn or circle path)', objects: true },
]

/** `deck`: what the first step is told (not the object-level ones); `all`: what the second step is told */
/** the ids the second step must choose from (plus `other` with the person's own words) */
export const UNSUPPORTED_IDS = [...[...NEVER, ...NOT_YET].filter((x) => !x.byCode), ...APP_REQUESTS].map((x) => x.id) as [string, ...string[]]
export const unsupportedLabels = (scope: 'deck' | 'all' = 'all'): string => [...[...NEVER, ...NOT_YET].filter((x) => !x.byCode && (scope === 'all' || !x.objects)).map((x) => `${x.id} = ${x.label}`), appRequestLabels(scope === 'deck' ? 'deck' : 'object')].join('; ')

/** the plain answer for one thing that cannot be done: when the model gave the id (or the label) of an item in the lists above, the way forward is added from the list (never worded by the model) */
export function refusalNote(said: string): string {
  const clean = said.replace(/[.\s]+$/, '')
  const hit = [...NEVER, ...NOT_YET, ...APP_REQUESTS.flatMap((x) => (x.label && x.instead ? [{ id: x.id, label: x.label, instead: x.instead }] : []))].find((x) => x.id === clean.toLowerCase() || x.label.toLowerCase() === clean.toLowerCase())
  return hit ? `I can't do that from the chat: ${hit.label}. ${hit.instead.charAt(0).toUpperCase()}${hit.instead.slice(1)}.` : `I can't do that yet: ${clean}. Ask me "what can you do?" to see what I can.`
}
