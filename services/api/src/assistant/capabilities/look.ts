import { z } from 'zod'
import { addressIsInMessage } from '../../attachments/roles.ts'
import { lockedSlides } from './preflight.ts'
import { DESIGNS, FONT_PAIRS, IMAGE_BG_LAYOUTS, keepsOwnBackground, PREMIUM_THEME_IDS, THEMES, applyBrandToTheme, siteLookChange, backgroundRefusal, backgroundState, isDark, makeColors, removablePictures, slideTitle, type BrandInput, type BrandPick } from '@prompttoppt/theme'
import { describeSlides, parseSlideRange, type BackgroundOp, type SlideBrand, type SlideContent } from '@prompttoppt/validation'
import { numberOf } from '../state.ts'
import { VALUES } from '../understand.ts'
import { colourSceneNote, isSceneSlide, templatePictureScenes } from './template-notes.ts'
import { colourWord } from './colour-words.ts'
import { awayFrom, familyOf, rememberedUnwanted, unwantedFamily } from './unwanted-colour.ts'
import { kitByName } from './brand-kit.ts'
import { mapFont } from '../../brand/fonts.ts'
import { pairForStyle, styleFromWords } from '../font-styles.ts'
import { allowedPlacements } from '../../ai/ai-assist.ts'
import type { Capability, RunCtx, Step } from './types.ts'

/**
 * The look of the deck (palette, template, fonts, motion) and of particular slides (background, readability, pictures). All done by code
 * from the values stage 2 extracted; only "a template with this mood" needs a small choosing call on the cheapest model.
 */

export const palette: Capability<z.infer<typeof VALUES.palette>> = {
  family: 'palette', values: VALUES.palette, scope: 'deck', cost: 'action', deckWide: true,
  async run(ctx, _ids, v) {
    // colours FROM an attached picture: read from its pixels (brand/picture-palette.ts), exactly; never colours the model picked for the topic
    let fromNote: string | null = null
    if (v.fromPicture || v.fromSlidePicture) {
      // (from a picture ON a slide: the one there, or the one selected; several is said, never guessed)
      const at = v.fromSlidePicture ? ctx.virtual.slides.find((s) => s.id === v.fromSlidePicture) : undefined
      const there = (at?.elements ?? []).filter((e) => e.type === 'image' && !e.decorative && !e.brand && !!e.src), chosen = there.filter((e) => ctx.selection.elementIds.includes(e.id))
      const one = chosen.length === 1 ? chosen[0] : there.length === 1 ? there[0] : undefined
      if (v.fromSlidePicture && !one) return { ops: [], refused: [at && there.length ? `Slide ${numberOf(ctx.state, at.id)} has ${there.length} pictures: select the one to take the colours from, then ask again. The colours stay as they are.` : `There is no picture on ${at ? `slide ${numberOf(ctx.state, at.id)}` : 'that slide'} to take colours from, so the colours stay as they are.`] }
      const pic = one ? { url: (one as { src: string }).src, title: `the photo on slide ${numberOf(ctx.state, at!.id)}` } : ctx.attached.find((a) => a.id === v.fromPicture && a.type === 'image' && !!a.url)
      const p = pic && ctx.pictureColors ? await ctx.pictureColors(pic.url!) : null
      if (!pic || !p) return { ops: [], refused: [`I could not read the colours of ${one ? pic!.title : 'the picture you attached'}, so the colours stay as they are.`] }
      if (!p.primary) return { ops: [], refused: [`${pic.title.charAt(0).toUpperCase()}${pic.title.slice(1)} has no colours to take (it is black and white), so the colours stay as they are.`] }
      v = { primary: p.primary, accent: p.accent!, mode: v.mode ?? p.mode }
      fromNote = `Took the colours from ${pic.title}: ${p.primary} and ${p.accent}${p.accentDerived ? ' (it has one colour family, so the second is a shade of it)' : ''}, ${v.mode} like the picture.`
    }
    const remembered = fromNote || unwantedFamily(ctx.instruction) ? null : rememberedUnwanted(ctx.memory?.notes ?? [], ctx.instruction)
    const unwanted = fromNote ? null : unwantedFamily(ctx.instruction) ?? remembered
    if (!v.primary && !v.accent && !v.mode && !v.background && (!unwanted || remembered)) return { ops: [], refused: ['Tell me which colours you would like (for example "navy and gold").'] }
    const c = ctx.virtual.theme.colors
    const now = isDark(c.background) ? 'dark' : 'light'
    // asking for the mode the deck is already in changes nothing: said so, not "done"
    if (v.mode && !v.primary && !v.accent && (!unwanted || remembered) && v.mode === now) return { ops: [], already: [`The presentation is already in ${now} mode.`] }
    // every slide is a scene of an animated template, whose artwork keeps its own colours: the change would show on NOTHING the person sees now. Asked first, never a "Done" with no visible change
    const scenes = ctx.virtual.slides.filter(isSceneSlide).length
    if (scenes > 0 && scenes === ctx.virtual.slides.length && ctx.confirm?.kind !== 'proceed') {
      return { ops: [], ask: { text: `All ${scenes} slides use an animated template, whose artwork keeps the template's own colours, so new deck colours would not change any slide you have now: only slides you add later. Change the deck colours anyway?`, options: [{ label: 'Yes, change them', reply: 'Yes, change the deck colours', confirm: { kind: 'proceed', tasks: [{ family: 'palette', targets: [], values: v as Record<string, unknown> }] } }, { label: 'No, leave it', reply: 'No, leave the colours as they are' }] } }
    }
    const sceneNote = colourSceneNote(ctx.virtual)
    const mode = v.background ? (isDark(v.background) ? 'dark' : 'light') : v.mode ?? now
    let primary = v.primary ?? c.primary, accent = v.accent ?? c.accent
    const notes: string[] = [...(fromNote ? [fromNote] : []), ...(sceneNote ? [sceneNote] : [])]
    // a colour they REJECTED ("the green is not good") is gone from every deck colour, the accent (and the secondary made from it) too: never a "Done" with green still there (R26)
    if (unwanted) {
      const moved: string[] = []
      if (familyOf(primary) === unwanted) { primary = awayFrom(primary, unwanted); moved.push(`the main colour is now ${primary}`) }
      const sec = makeColors({ primary, accent, mode }).secondary
      if (familyOf(accent) === unwanted || familyOf(sec) === unwanted) { accent = awayFrom(primary, unwanted); moved.push(`the second colour is now ${accent}`) }
      if (moved.length) notes.push(`No ${unwanted} is left in the deck colours${remembered ? ', as you asked me to remember' : ''}: ${moved.join(' and ')}.`)
    }
    // said, not silent: a colour that had to be changed to stay readable, and slides whose own background colour keeps hiding the deck's
    if (v.primary && primary === v.primary) {
      const got = makeColors({ primary, accent, mode, ...(v.background ? { ground: v.background } : {}) }).primary
      if (got.toUpperCase() !== v.primary.toUpperCase()) notes.push(`${v.primary.toUpperCase()} is too dark to read as a headline colour on a ${mode} slide, so the main colour became ${got.toUpperCase()}. To see ${v.primary.toUpperCase()} itself, ask for it as the background.`)
    }
    if (!v.background) {
      const own = ctx.virtual.slides.filter((s) => keepsOwnBackground(s, ctx.virtual.theme)).length
      if (own > 0) notes.push(`${own === ctx.virtual.slides.length ? 'Every slide has' : `${own} slide${own === 1 ? ' has' : 's have'}`} its own background colour, so the new deck colours do not change ${own === 1 ? 'it' : 'them'}. Tell me the background colour you want (a colour name or a code like #023020) and I will set it on every slide.`)
    }
    return { ops: [{ op: 'set_colors', primary, accent, mode, ...(v.background ? { background: v.background } : {}) }], ...(notes.length ? { notes } : {}) }
  },
}

const CATALOGUE = [...THEMES.map((t) => ({ id: t.id, name: t.name, category: 'basic', tagline: '', premium: PREMIUM_THEME_IDS.includes(t.id), mode: isDark(t.colors.background) ? 'dark' : 'light' })),
  ...DESIGNS.map((d) => ({ id: d.id, name: d.name, category: d.category, tagline: d.tagline, premium: d.premium, mode: isDark(d.theme.colors.background) ? 'dark' : 'light' }))]
const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

/** a theme of theirs by the name they say: exact, else the only one containing it */
function themeByName<T extends { name: string }>(list: readonly T[], said: string): T | undefined {
  const want = norm(said).replace(/\b(my|our|the|theme)\b/g, '').trim()
  if (!want) return undefined
  const exact = list.filter((t) => norm(t.name) === want)
  const part = exact.length ? exact : list.filter((t) => norm(t.name).includes(want))
  return part.length === 1 ? part[0] : undefined
}

export const template: Capability<z.infer<typeof VALUES.template>> = {
  family: 'template', values: VALUES.template, scope: 'deck', cost: 'action', deckWide: true,
  async run(ctx, _ids, v) {
    // one of the person's OWN themes (made from a brand kit) by its name, before our templates: the theme worked out from the kit as it is now (brand/themes.ts)
    const mine = v.name ? themeByName(ctx.brandThemeList ?? [], v.name) : undefined
    if (mine) return { ops: [], applied: [`Applied your theme "${mine.name}"`], slideOps: { brandThemes: [mine.theme] } }
    // a named template is found by code; only "something more modern / darker / for a bank" needs choosing
    const named = v.name ? CATALOGUE.find((t) => norm(t.name) === norm(v.name!) || t.id === v.name) ?? CATALOGUE.find((t) => norm(t.name).includes(norm(v.name!))) : undefined
    if (named) return { ops: [{ op: 'set_template', id: named.id }] }
    const allowed = CATALOGUE.filter((t) => (ctx.ent.features.premiumTemplates || !t.premium) && t.id !== ctx.virtual.theme.id && t.id !== (ctx.virtual.theme as { templateId?: string }).templateId)
    const out = await ctx.write({
      card: 'template', route: 'fast', schema: z.object({ templateId: z.string().max(80) }),
      rules: 'Choose the ONE template from input.templates (id|name|category|mode|tagline) whose look best matches input.want and suits the deck\'s topic (input.deck). Return {"templateId":"<id>"}.',
      input: { want: v.mood ?? v.name ?? ctx.instruction, deck: { title: ctx.virtual.title, slides: ctx.state.slides.slice(0, 8).map((r) => r.title) }, templates: allowed.map((t) => `${t.id}|${t.name}|${t.category}|${t.mode}|${t.tagline}`) },
    })
    return allowed.some((t) => t.id === out.templateId) ? { ops: [{ op: 'set_template', id: out.templateId }] } : { ops: [], refused: [`I couldn't find a template like that${v.name ? ` ("${v.name}")` : ''}. Open the Templates panel to browse them.`] }
  },
}

export const fonts: Capability<z.infer<typeof VALUES.fonts>> = {
  family: 'fonts', values: VALUES.fonts, scope: 'deck', cost: 'action', deckWide: true,
  async run(ctx, _ids, v) {
    const norm = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
    // a KIND of font ("a serif font") is code's pick from font-styles.ts: the model's style, else the kind the message's own words say. A font name the model gave that is NOT in the message is then
    // not an answer to "which font" but to "which kind", and the kind is used (never a refusal for a request that can be done, E21)
    const named0 = (f: string | undefined) => !!f && norm(ctx.instruction).includes(norm(f))
    const unnamedFont = [v.font, v.bodyFont].some((f) => f !== undefined && !named0(f))
    const kind = !v.pair ? (v.style ?? (unnamedFont || (!v.font && !v.bodyFont) ? styleFromWords(ctx.instruction) : null)) : null
    if (kind && (!(v.font || v.bodyFont) || unnamedFont)) {
      const key = pairForStyle(kind, ctx.virtual.theme.fonts.heading), [h, b] = FONT_PAIRS[key]
      return { ops: [{ op: 'set_fonts', pair: key }], notes: [`You asked for a ${kind === 'sans' ? 'sans-serif' : kind} look, so the headings are now ${h}${b !== h ? ` with ${b} for the body text` : ''}.`] }
    }
    if (v.pair && !v.font && !v.bodyFont) {
      // "change the fonts" with no font named, and the pair picked is the one the deck already has: another pair, said, never "Done" for nothing and never "already like
      // that" for a request to change (R06, 2026-12-15). A pair whose font they named ("use Playfair") stays as asked; the check then says it is already so.
      const [h, b] = FONT_PAIRS[v.pair as keyof typeof FONT_PAIRS], cur = ctx.virtual.theme.fonts
      if (cur.heading === h && cur.body === b && !norm(ctx.instruction).includes(norm(h)) && !norm(ctx.instruction).includes(norm(v.pair))) {
        const other = (h === 'Plus Jakarta Sans' ? 'playfair' : 'jakarta') as keyof typeof FONT_PAIRS
        const [oh, ob] = FONT_PAIRS[other]
        return { ops: [{ op: 'set_fonts', pair: other }], notes: [`The deck already used ${h}, so I changed it to ${oh}${ob !== oh ? ` with ${ob} for the body text` : ''}.`] }
      }
      return { ops: [{ op: 'set_fonts', pair: v.pair }] }
    }
    // fonts they NAMED (headings, body, or one for both): the same matcher as a website's or a new deck's fonts (brand/fonts.ts); a font we do not have is said with the one used, never swapped silently.
    // Each font must be one the person NAMED in their message (as footer words and a website's address must be): never a name the model made up ("uploaded", "brand font")
    const named = (f: string | undefined) => !!f && norm(ctx.instruction).includes(norm(f))
    const heading = v.font !== undefined ? v.font : undefined, body = v.bodyFont
    const unnamed = [heading, body].filter((f): f is string => f !== undefined && !named(f))
    if (unnamed.length) return { ops: [], refused: [`I did not change the fonts: I could not find ${unnamed.map((f) => `"${f}"`).join(' and ')} in your message, so tell me the name of the font you want (like Montserrat), and I will use it or the closest one I have.`] }
    const cur = ctx.virtual.theme.fonts
    const notes: string[] = []
    const pick = (name: string, role: 'heading' | 'body') => { const m = mapFont(name, role); if (!m.exact) notes.push(`I don't have the font "${m.original}", so I used the closest one I have, ${m.family}.`); return m.family }
    const h = heading ? pick(heading, 'heading') : cur.heading
    // one font named: the body text follows the pair it belongs to (or the same font); two named: each is its own
    const pair = heading ? Object.entries(FONT_PAIRS).find(([, [ph]]) => ph === h) : undefined
    const b = body ? pick(body, 'body') : heading ? (pair ? pair[1][1] : h) : cur.body
    const fonts = { heading: h, body: b }
    const label = h === b ? h : `${h} for headings, ${b} for body text`
    if (cur.heading === fonts.heading && cur.body === fonts.body) return { ops: [], notes, already: [`The deck already uses ${label}.`] }
    return { ops: [], notes, applied: [`Changed the fonts to ${label}`], slideOps: { brandThemes: [{ ...ctx.virtual.theme, fonts }] } }
  },
}

export const motion: Capability<z.infer<typeof VALUES.motion>> = {
  family: 'motion', values: VALUES.motion, scope: 'deck', cost: 'action', deckWide: true,
  async run(ctx, _ids, v) {
    // turning off the animation of the WHOLE deck is shown first and confirmed (the slides' own animations are lost; Ctrl+Z puts them back)
    if (v.preset === 'none' && ctx.confirm?.kind !== 'clear_animations' && ctx.virtual.slides.length >= 3) return { ops: [], ask: { text: `This turns off the animation on all ${ctx.virtual.slides.length} slides, including any you set up yourself (Ctrl+Z puts them back right after). Turn them all off?`, options: [{ label: 'Yes, turn them off', reply: 'Yes, turn off all the animations', confirm: { kind: 'clear_animations' } }, { label: 'No, keep them', reply: 'No, keep my animations' }] } }
    return { ops: [{ op: 'set_motion', preset: v.preset }] }
  },
}

/** a gradient's direction in the person's words, as the angle the slide draws it at (CSS: 90° runs left to right, 180° top to bottom) */
const DIRECTION_ANGLE = { left_to_right: 90, right_to_left: 270, top_to_bottom: 180, bottom_to_top: 0, diagonal: 135 } as const
const POSITION_FOCUS = { top: { x: 0.5, y: 0 }, center: { x: 0.5, y: 0.5 }, bottom: { x: 0.5, y: 1 }, left: { x: 0, y: 0.5 }, right: { x: 1, y: 0.5 } } as const

/**
 * Slides' backgrounds. Every change is one the editor's background engine takes (apps/editor/src/editor/background.ts): it reads what is behind the slide and replaces, updates or
 * adds on top. Here the request is turned into those changes, and what cannot be done on a slide AS IT IS (an overlay over a plain colour, a direction for a slide with no gradient)
 * is said before anything is promised, with the same rule the engine uses (packages/theme background-state.ts).
 */
export const background: Capability<z.infer<typeof VALUES.background>> = {
  family: 'background', values: VALUES.background, scope: 'slides', cost: 'action',
  preflight: lockedSlides,
  async run(ctx, ids, v) {
    const ops: Step['ops'] = [], notes: string[] = [], refused: string[] = [], applied: string[] = []
    const gradients: { slideId: string; from: string; to: string; kind?: 'radial' | undefined; angle?: number | undefined }[] = [], clearPictures: string[] = [], blurs: { slideId: string; blur: number }[] = [], patterns: { slideId: string; kind: 'dots' | 'grid' | 'lines' | 'diagonal' | null }[] = []
    const backgroundOps: { slideId: string; op: BackgroundOp }[] = []
    // a colour named by word ("our brand colour", "the accent colour"): the colour itself, from the deck or the saved brand, or the reason it cannot be used
    if (v.from !== undefined) return copyBackgroundFrom(ctx, ids, v.from)
    if (v.color && v.color !== 'deck' && !/^#/.test(v.color)) { const c = colourWord(ctx, v.color, 'hex'); if (!c.ok) return { ops: [], refused: [`I did not change the background: ${c.why}.`] }; v = { ...v, color: c.value } }
    const angle = v.angle ?? (v.direction ? DIRECTION_ANGLE[v.direction] : undefined)
    for (const id of ids) {
      const row = ctx.state.slides.find((r) => r.id === id)
      const n = numberOf(ctx.state, id) || ctx.virtual.slides.findIndex((s) => s.id === id) + 1
      if (row?.locked) { refused.push(`Slide ${n} is locked; skipped.`); continue }
      const slide = ctx.virtual.slides.find((s) => s.id === id)
      const st = slide ? backgroundState(slide, ctx.virtual.theme, ctx.virtual.aspectRatio) : undefined
      // the slide's background as THIS request leaves it (a new gradient makes a direction possible; a new colour makes an overlay impossible)
      let kind = st?.kind, hasOverlay = !!st?.overlay
      let replaced = false
      const engine = (op: BackgroundOp, line: string) => {
        // judged on the background as the earlier parts of this request leave it (a colour just chosen has no overlay and no full-slide panel)
        const now = st && { ...st, kind: kind!, overlay: hasOverlay ? st.overlay ?? { color: '#000000', opacity: 0.45, source: 'background' as const } : undefined, cover: replaced ? undefined : st.cover }
        const why = now ? backgroundRefusal(now, op) : null
        if (why) { refused.push(`Slide ${n}: ${why.charAt(0).toLowerCase()}${why.slice(1)}`); return }
        backgroundOps.push({ slideId: id, op })
        applied.push(line) // (the checked claim words it in the end; one the slide already showed is said as "already")
        if (op.kind === 'overlay') hasOverlay = true
        if (op.kind === 'overlay_off') hasOverlay = false
        if (op.kind === 'reset') kind = 'color'
      }
      if (v.reset) { engine({ kind: 'reset' }, `Put the design's own background back on slide ${n}`); continue }
      if (v.pattern) {
        // a pattern over the slide's colour (a gradient or picture slide takes the deck's background colour first, as the editor's Pattern buttons do)
        patterns.push({ slideId: id, kind: v.pattern === 'none' ? null : v.pattern })
        // (a slide-ops change must say what it did, or the route takes the answer for "nothing changed"; the checked claim words it in the end)
        applied.push(v.pattern === 'none' ? `Took the pattern off the background of slide ${n}` : `Gave slide ${n} a ${v.pattern} background pattern`)
        continue
      }
      if (v.blur) {
        // the background PICTURE softened (the editor's Blur picture slider: soft 4, strong 10); a slide without one is said, never skipped quietly
        if (row && row.background !== 'picture') { const own = (slide?.elements ?? []).some((e) => e.type === 'image'); refused.push(`Slide ${n} has no background picture to ${v.blur === 'none' ? 'sharpen' : 'blur'}.${own ? ` It has a picture on the slide itself: say "${v.blur === 'none' ? 'sharpen' : 'blur'} the picture on slide ${n}" if you mean that one.` : ''}`); continue }
        blurs.push({ slideId: id, blur: v.blur === 'none' ? 0 : v.blur === 'soft' ? 4 : 10 })
        applied.push(v.blur === 'none' ? `Made the background picture of slide ${n} sharp again` : `Softened the background picture of slide ${n}`)
      }
      // what is behind the slide: REPLACED (a picture taken off, a gradient, a colour)
      if (v.removePicture) {
        if (row && row.background !== 'picture') refused.push(`Slide ${n} has no background picture.`)
        else { clearPictures.push(id); applied.push(`Removed the background picture of slide ${n}`); kind = 'color'; hasOverlay = false }
        replaced = true
      } else if (v.gradient) {
        // a new gradient keeps the slide's gradient's way of running (radial, direction) unless the person said one
        const radial = v.radial ?? (st?.kind === 'gradient' ? st.gradient?.radial : undefined)
        gradients.push({ slideId: id, from: v.gradient[0], to: v.gradient[1], ...(radial ? { kind: 'radial' as const } : {}), ...(angle !== undefined ? { angle } : {}) })
        applied.push(`Gave slide ${n} a ${radial ? 'radial ' : ''}gradient background`)
        if (kind === 'image') hasOverlay = false
        kind = 'gradient'; replaced = true
      } else if (v.color) { ops.push({ op: 'set_slide_background', slideId: id, color: v.color }); kind = 'color'; hasOverlay = false; replaced = true }
      // what goes on or changes in it (UPDATED, or ADDED on top)
      if (angle !== undefined && !v.gradient) engine({ kind: 'gradient_angle', angle }, `Turned the gradient of slide ${n}`)
      if (v.overlay === 'none') engine({ kind: 'overlay_off' }, `Took the overlay off the background of slide ${n}`)
      else if (v.overlay || v.overlayPercent !== undefined) {
        const color = v.overlay === 'dark' ? '#000000' : v.overlay === 'light' ? '#FFFFFF' : v.overlay
        engine({ kind: 'overlay', ...(color ? { color } : {}), ...(v.overlayPercent !== undefined ? { opacity: v.overlayPercent / 100 } : {}) }, `Put an overlay over the background of slide ${n}`)
      }
      if (v.fit || v.position) engine({ kind: 'image_fit', ...(v.fit ? { fit: v.fit === 'whole' ? 'contain' as const : 'cover' as const } : {}), ...(v.position ? { focus: POSITION_FOCUS[v.position] } : {}) }, `Changed how the background picture of slide ${n} sits`)
      if (v.adjust) engine({ kind: 'adjust', how: v.adjust }, `Made the background of slide ${n} ${v.adjust.replace('_', ' ')}`)
      if (!replaced && !v.blur && !v.adjust && !v.overlay && v.overlayPercent === undefined && !v.fit && !v.position && angle === undefined) refused.push('Tell me which colour the background should be.')
    }
    return { ops, notes, refused, applied, slideOps: { gradients, clearPictures, blurs, patterns, backgroundOps } }
  },
}

/** slide N's background, as it is (colour, pattern, gradient with its angle, picture with its blur, or the deck's own), on the other slides: ONE rule with the editor's Background menu */
function copyBackgroundFrom(ctx: RunCtx, ids: string[], from: number): Step {
  const src = ctx.virtual.slides[from - 1]
  if (!src) return { ops: [], refused: [`There is no slide ${from} — this deck has ${ctx.virtual.slides.length} slides.`] }
  const refused: string[] = [], to: string[] = []
  for (const id of ids) {
    if (id === src.id) continue
    if (ctx.state.slides.find((r) => r.id === id)?.locked) { refused.push(`Slide ${numberOf(ctx.state, id)} is locked; skipped.`); continue }
    to.push(id)
  }
  if (!to.length) return { ops: [], refused: refused.length ? refused : [`Name the slides that should get the background of slide ${from}.`] }
  return { ops: [], refused, applied: [`Gave ${to.length === 1 ? `slide ${numberOf(ctx.state, to[0]!)}` : `${to.length} slides`} the background of slide ${from}`], slideOps: { backgroundCopies: [{ fromSlideId: src.id, slideIds: to }] } }
}

export const readability: Capability<z.infer<typeof VALUES.readability>> = {
  family: 'readability', values: VALUES.readability, scope: 'slides', cost: 'action',
  async run(ctx, ids) {
    if (ids.length === ctx.virtual.slides.length && ids.length > 1) return { ops: [{ op: 'fix_readability', slideId: null }] }
    return { ops: ids.map((id) => ({ op: 'fix_readability' as const, slideId: id })) }
  },
}

/** the person asks for a picture to be REPLACED (not added): "replace / swap / change the picture on slide 3", "use a bakery photo instead of the picture" */
const REPLACE_PICTURE = /\b(?:replace|swap|switch|exchange|change)\b[^.]{0,40}\b(?:pictures?|photos?|images?)\b|\binstead\s+of\s+(?:the|this|that|my)\s+(?:pictures?|photos?|images?)\b/i
/** "exchange the photos of slide 2 and slide 3": two pictures trade places, each in the frame of the other, exactly (no search, no new picture) */
function exchangePictures(ctx: RunCtx, ids: string[]): Step {
  const found = ids.flatMap((id) => { const s = ctx.virtual.slides.find((x) => x.id === id)!; return s.elements.filter((e): e is Extract<typeof e, { type: 'image' }> => e.type === 'image' && !e.decorative && !e.brand && !!e.src).map((e) => ({ s, e, n: numberOf(ctx.state, id) })) })
  const locked = ids.filter((id) => ctx.virtual.slides.find((x) => x.id === id)?.locked).map((id) => numberOf(ctx.state, id))
  if (locked.length) return { ops: [], refused: [`Slide ${locked.join(' and ')} is locked, so I left the pictures where they are. Unlock it first.`] }
  const picked = found.filter((x) => ctx.selection.elementIds.includes(x.e.id)), pair = picked.length === 2 ? picked : found
  const per = ids.map((id) => ({ n: numberOf(ctx.state, id), k: found.filter((x) => x.s.id === id).length }))
  if (pair.length !== 2 || (ids.length === 2 && picked.length !== 2 && per.some((x) => x.k !== 1))) return { ops: [], refused: [`To exchange two pictures I need exactly one on each slide (${per.map((x) => `slide ${x.n} has ${x.k || 'none'}`).join(', ')}): select the two pictures you mean, or tell me which slides.`] }
  const [a, b] = pair as [typeof found[number], typeof found[number]]
  return { ops: [], applied: [a.s === b.s ? `Exchanged the two pictures of slide ${a.n}` : `Exchanged the pictures of slides ${a.n} and ${b.n}`], slideOps: { swaps: [{ slideId: a.s.id, elementId: a.e.id, url: b.e.src!, alt: b.e.alt ?? '', fit: b.e.fit, source: 'exchange' }, { slideId: b.s.id, elementId: b.e.id, url: a.e.src!, alt: a.e.alt ?? '', fit: a.e.fit, source: 'exchange' }] } }
}

/**
 * Where a NEW picture goes when the words do not say: behind the words of a cover, a quote or a closing slide (the design has a picture layout for those, with the wash that keeps them readable). A
 * floating picture was put in the middle of the cover, on top of its title, and called done (2026-12-24).
 */
const PLACE_SAID = /\b(?:float\w*|corner|left|right|top|bottom|beside|next\s+to|under|above|below|small|little|cent(?:re|er)|middle|behind|background|full)\b/i
export const picturePlace = <P extends string>(s: { layoutId: string; manual?: boolean | undefined; content?: unknown }, asked: P, words: string): P | 'background' => (asked === 'floating' && !PLACE_SAID.test(words) && !s.manual && !!s.content && (IMAGE_BG_LAYOUTS as readonly string[]).includes(s.layoutId) ? 'background' : asked)

export const picture: Capability<z.infer<typeof VALUES.picture>> = {
  family: 'picture', values: VALUES.picture, scope: 'slides', cost: 'action',
  preflight: lockedSlides,
  async run(ctx, ids, v) {
    if (v.attached?.length) return placeAttached(ctx, ids, v)
    if (v.exchange) return exchangePictures(ctx, ids)
    // one of the person's OWN uploads only when their own words say so ("my photo", "our logo", "the one I uploaded"); "replace this image with a better one" is a new free photo, whatever the model wrote
    if (v.replace !== undefined && !/\b(my|mine|our|ours|uploaded|upload|uploads)\b/i.test(ctx.instruction)) v = { ...v, replace: undefined }
    // taking the pictures off THREE or more slides is shown first and confirmed (Ctrl+Z puts them back right after)
    if (v.remove && ids.length >= 3 && ctx.confirm?.kind !== 'clear_pictures') {
      const withPic = ids.filter((id) => ctx.virtual.slides.find((x) => x.id === id)?.elements.some((e) => e.type === 'image' && !e.decorative && !e.brand && !!e.src && !e.locked)).length
      if (withPic >= 3) return { ops: [], ask: { text: `This takes the pictures off ${withPic} slides. Your words stay as they are, and Ctrl+Z puts the pictures back right after. Remove them?`, options: [{ label: 'Yes, remove them', reply: 'Yes, remove the pictures', confirm: { kind: 'clear_pictures' } }, { label: 'No, keep them', reply: 'No, keep my pictures' }] } }
    }
    const ops: Step['ops'] = [], applied: string[] = [], notes: string[] = [], refused: string[] = [], clearPictures: string[] = [], uploads: { slideId: string; placement: 'background' | 'beside' | 'floating'; url: string; alt: string }[] = [], cutouts: { slideId: string; elementId: string; url: string; line: string }[] = [], swaps: { slideId: string; elementId: string; url: string; alt: string }[] = []
    const wholeDeck = ids.length > 1 && ids.length === ctx.virtual.slides.length
    for (const id of ids) {
      const s = ctx.virtual.slides.find((x) => x.id === id)
      if (!s) continue
      const n = numberOf(ctx.state, id) || ctx.virtual.slides.indexOf(s) + 1
      if (s.locked) { refused.push(`Slide ${n} is locked; skipped.`); continue }
      if (v.replace !== undefined) {
        // one of the person's OWN uploaded pictures where a picture is: the selected picture, else the only one, else we ask which (never a guess)
        const pics = s.elements.filter((e) => e.type === 'image' && !e.decorative && !e.brand && !!e.src)
        const sel = pics.filter((e) => ctx.selection.elementIds.includes(e.id))
        const target = sel.length ? sel : pics.length === 1 ? pics : []
        if (pics.length > 0 && target.length === 0) { refused.push(`Slide ${n} has ${pics.length} pictures: select the one to replace on the slide, then ask again.`); continue }
        const want = v.replace.trim().toLowerCase()
        const words = want.split(/\s+/).filter((w) => w.length > 1 && w !== 'latest' && w !== 'last' && w !== 'uploaded' && w !== 'upload' && w !== 'my' && w !== 'photo' && w !== 'picture' && w !== 'image')
        // no usable name from the model ("latest"): the person's OWN words decide if they name exactly one upload ("my coffee photo"); only then the newest
        const said = new Set(norm(ctx.instruction).split(' '))
        const named = ctx.uploads.filter((u) => norm(u.name).split(' ').some((w) => w.length > 2 && said.has(w)))
        const pick = !words.length ? (named.length === 1 ? named[0] : ctx.uploads[0]) : ctx.uploads.find((u) => words.every((w) => u.name.toLowerCase().includes(w))) ?? ctx.uploads.find((u) => words.some((w) => u.name.toLowerCase().includes(w)))
        if (!pick) { refused.push(ctx.uploads.length ? `I couldn't find an upload called "${v.replace}". Your latest uploads: ${ctx.uploads.slice(0, 5).map((u) => u.name).join(', ')}.` : "You have no uploaded pictures yet. Add one with Media > Upload, then ask again."); continue }
        if (pics.length === 0) {
          // no picture on the slide yet: the upload is ADDED (as a photo would be), where the slide can take it
          const can = allowedPlacements(s)
          const placement = can.includes(v.placement) ? v.placement : 'floating'
          if (placement !== v.placement) notes.push(`Slide ${n} can't take a picture beside the text, so ${pick.name} floats on the slide instead.`)
          uploads.push({ slideId: id, placement, url: pick.url, alt: pick.name })
          applied.push(`Put ${pick.name} on slide ${n}`)
          continue
        }
        for (const e of target) swaps.push({ slideId: id, elementId: e.id, url: pick.url, alt: pick.name })
        applied.push(`Replaced the picture on slide ${n} with ${pick.name}`)
        // a picture of an animated template is ONE picture wherever it is used (the Morph moves it): it changes on every slide that shows it, and that is said
        const scenes = target.length === 1 ? templatePictureScenes(ctx.virtual, id, target[0]!.id) : null
        if (scenes && scenes.total > 1) notes.push(`That picture is part of the template's animation, so it was replaced on all ${scenes.total - scenes.locked} slides that show it${scenes.locked ? ` (${scenes.locked} locked ${scenes.locked === 1 ? 'slide keeps' : 'slides keep'} the old one)` : ''}.`)
        continue
      }
      if (v.cutout) {
        // cutting the background out of a picture KEEPS the picture (never taken for removing it): the main pictures of the slide, the biggest first
        const main = s.elements.filter((e) => e.type === 'image' && !e.decorative && !e.locked && (e.opacity ?? 1) >= 0.5 && !!e.src).sort((a, b) => b.width * b.height - a.width * a.height)
        // "this image": the picture the person selected, only that one; nothing selected: the main pictures of the slide
        const chosen = main.filter((e) => ctx.selection.elementIds.includes(e.id))
        const pics = (chosen.length ? chosen : main).slice(0, 2)
        if (pics.length === 0) { refused.push(`Slide ${n} has no picture to remove the background of.`); continue }
        for (const e of pics) cutouts.push({ slideId: id, elementId: e.id, url: (e as { src: string }).src, line: `Removed the background of ${pics.length > 1 ? 'a picture' : 'the picture'} on slide ${n}` })
        continue
      }
      if (v.remove && (s.layoutId === 'morph-template' || s.layoutId === 'morph')) {
        // a Morph slide's pictures are objects of its template: taking them off here would break the Morph, and nothing would change on the slide, so it is never reported as done
        refused.push(`The pictures of slide ${n} belong to its Morph design, so I left them. To change one, use Media > Template pictures; to delete one, select it and press Delete.`)
        continue
      }
      if (v.remove) {
        // the picture side of a picture + text slide goes by switching it to the text layout (same words)
        if (s.layoutId === 'split-image-text' && s.content && !s.manual) {
          const c = s.content as Extract<SlideContent, { layout: 'split-image-text' }>
          ops.push({ op: 'restructure_slide', slideId: id, content: { layout: 'title-body', title: c.title, bullets: c.bullets, speakerNotes: c.speakerNotes, sources: c.sources } as SlideContent })
          if (s.background?.type === 'image') clearPictures.push(id) // (a background picture as well: that one is taken off too)
          continue
        }
        // asked of the whole deck: a slide without a picture is not part of the request, so nothing is said about it
        if (wholeDeck && !removablePictures(s)) continue
        clearPictures.push(id)
        applied.push(`Removed the pictures from slide ${n}`)
        continue
      }
      const subject = (v.subject ?? slideTitle(s.content)) || ctx.virtual.title
      if (v.source === 'ai') ops.push({ op: 'add_image', slideId: id, placement: picturePlace(s, v.placement, ctx.instruction), prompt: `${subject}, ${ctx.state.look.mode === 'dark' ? 'moody, deep tones' : 'bright, clean light'}, in the deck's colours, no text`, alt: subject.slice(0, 140) })
      else {
        let selected = s.elements.find((e) => e.type === 'image' && !e.decorative && ctx.selection.elementIds.includes(e.id))
        // "replace the picture on slide 3 with a photo of a bakery": the photo takes the place of the slide's picture (its own frame), never a second picture added next to it (suite 174 G13/P9, 2026-12-22).
        // One picture on the slide = that one; several and none selected = the person picks (a Morph slide's pictures are the template's own, changed in Media)
        if (!selected && REPLACE_PICTURE.test(ctx.instruction)) {
          const shown = s.elements.filter((e) => e.type === 'image' && !e.decorative && !e.brand && !!e.src && !e.locked)
          if (shown.length > 1) { refused.push(s.layoutId === 'morph-template' || s.layoutId === 'morph' ? `The pictures of slide ${n} belong to its Morph design, so I left them. To change one, use Media > Template pictures.` : `Slide ${n} has ${shown.length} pictures: select the one to replace on the slide, then ask again.`); continue }
          selected = shown[0]
          const scenes = selected ? templatePictureScenes(ctx.virtual, id, selected.id) : null
          if (scenes && scenes.total > 1) notes.push(`That picture is part of the template's animation, so it changes on all ${scenes.total - scenes.locked} slides that show it${scenes.locked ? ` (${scenes.locked} locked ${scenes.locked === 1 ? 'slide keeps' : 'slides keep'} the old one)` : ''}.`)
        }
        ops.push(selected ? { op: 'add_photo', slideId: id, placement: 'replace', elementId: selected.id, query: subject.slice(0, 120), alt: subject.slice(0, 140) } : { op: 'add_photo', slideId: id, placement: picturePlace(s, v.placement, ctx.instruction), query: subject.slice(0, 120), alt: subject.slice(0, 140) })
      }
    }
    if (wholeDeck && v.remove && !ops.length && !clearPictures.length && !refused.length) return { ops: [], already: ['There are no pictures to remove in this deck.'] }
    return { ops, applied, notes, refused, slideOps: { clearPictures, cutouts: cutouts.slice(0, 3), swaps: swaps.slice(0, 6), uploads: uploads.slice(0, 6) } }
  },
}

/**
 * The pictures the person ATTACHED to this message, put on the slides (assistant/attachments.ts decided they are to be shown): one picture per slide, on the slides the task names
 * and, when there are more pictures than slides, on the next slides after them. A slide that already shows a picture gets it REPLACED (the selected one, else its main picture);
 * a slide with none gets it added where the slide can take it. Never a stock photo or an AI picture in their place.
 */
function placeAttached(ctx: RunCtx, ids: string[], v: z.infer<typeof VALUES.picture>): Step {
  const pics = (v.attached ?? []).map((id) => ctx.attached.find((a) => a.id === id)).filter((a): a is NonNullable<typeof a> => !!a && a.type === 'image' && !!a.url)
  if (!pics.length) return { ops: [], refused: ['I could not find the pictures you attached, so nothing was changed. Attach them again and ask once more.'] }
  const slides = ctx.virtual.slides
  const open = (id: string) => { const s = slides.find((x) => x.id === id); return !!s && !s.locked }
  const order = ids.filter(open)
  // more pictures than named slides: the following slides take the rest (in deck order after the last named one, then from the start)
  if (order.length < pics.length) {
    const last = order.length ? slides.findIndex((x) => x.id === order.at(-1)) : -1
    for (const s of [...slides.slice(last + 1), ...slides.slice(0, Math.max(0, last + 1))]) { if (order.length >= pics.length) break; if (!order.includes(s.id) && open(s.id)) order.push(s.id) }
  }
  const applied: string[] = [], notes: string[] = [], refused: string[] = []
  const uploads: { slideId: string; placement: 'background' | 'beside' | 'floating'; url: string; alt: string }[] = [], swaps: { slideId: string; elementId: string; url: string; alt: string }[] = []
  pics.slice(0, order.length).forEach((pic, k) => {
    const id = order[k]!, s = slides.find((x) => x.id === id)!
    const n = numberOf(ctx.state, id) || slides.indexOf(s) + 1
    const shown = s.elements.filter((e) => e.type === 'image' && !e.decorative && !e.brand && !!e.src && !e.locked)
    const target = shown.find((e) => ctx.selection.elementIds.includes(e.id)) ?? [...shown].sort((a, b) => b.width * b.height - a.width * a.height)[0]
    if (target) {
      swaps.push({ slideId: id, elementId: target.id, url: pic.url!, alt: pic.title.slice(0, 140) })
      applied.push(`Replaced the picture on slide ${n} with your picture ${pic.title}`)
      const scenes = templatePictureScenes(ctx.virtual, id, target.id)
      if (scenes && scenes.total > 1) notes.push(`The picture on slide ${n} is part of the template's animation, so it changed on all ${scenes.total - scenes.locked} slides that show it.`)
      return
    }
    const can = allowedPlacements(s)
    const placement = can.includes(v.placement) ? v.placement : can.includes('beside') ? 'beside' : 'floating'
    uploads.push({ slideId: id, placement, url: pic.url!, alt: pic.title.slice(0, 140) })
    applied.push(`Put your picture ${pic.title} on slide ${n}`)
  })
  if (pics.length > order.length) refused.push(`${pics.length - order.length} of your pictures had no free slide (${pics.slice(order.length).map((p) => p.title).join(', ')}): name a slide for ${pics.length - order.length === 1 ? 'it' : 'them'} and ask again.`)
  return { ops: [], applied, notes, refused, slideOps: { uploads, swaps } }
}

export const refreshPictures: Capability<z.infer<typeof VALUES.refresh_pictures>> = {
  family: 'refresh_pictures', values: VALUES.refresh_pictures, scope: 'deck', cost: 'action', deckWide: true,
  async run(ctx) {
    if (ctx.confirm?.kind === 'refresh_pictures') return { ops: [{ op: 'refresh_images' }] }
    // replacing the pictures of EVERY slide is shown first and confirmed (your words stay)
    return { ops: [], ask: { text: 'This replaces the pictures on every slide with new ones that match each slide. Your words stay exactly as they are, and the pictures you have now are lost (Ctrl+Z puts them back right after). Replace all the pictures?', options: [{ label: 'Yes, replace them', reply: 'Yes, replace all the pictures', confirm: { kind: 'refresh_pictures' } }, { label: 'No, keep them', reply: 'No, keep my pictures' }] } }
  },
}

export const brand: Capability<z.infer<typeof VALUES.brand>> = {
  // not deck-wide: a brand can go on some slides only, so "only this slide" mode is answered inside (that slide, or refused for others)
  // scope 'none': slides named as the task's targets ("slides 2 to 4") or in values.slides both mean those slides; no slides named = the whole deck
  family: 'brand', values: VALUES.brand, scope: 'none', cost: 'action',
  async run(ctx, ids, v): Promise<Step> {
    const total = ctx.virtual.slides.length
    if (!v.slides && ids.length && ids.length < total) v = { ...v, slides: ids.map((id) => ctx.virtual.slides.findIndex((x) => x.id === id) + 1).filter((n) => n > 0).join(', ') }
    if (ctx.state.onlySlideId && !v.slides) v = { ...v, slides: String(numberOf(ctx.state, ctx.state.onlySlideId)) } // (only this slide is open to change: the brand goes on it)
    if (v.remove) return takeSlideBrandOff(ctx, v)
    if (v.site) return siteBrand(ctx, v)
    if (v.logoFrom) { const a = ctx.attached.find((x) => x.id === v.logoFrom && x.type === 'image' && !!x.url); if (a) return logoFileBrand(ctx, v, { url: a.url!, name: a.title }) }
    if (v.logoFile) return logoFileBrand(ctx, v)
    let b = ctx.brand
    if (v.kit) {
      const k = kitByName(ctx.brandKits ?? [], v.kit)
      if ('why' in k) return { ops: [], refused: [`I changed nothing: ${k.why}.`] }
      b = { name: k.name, primary: k.primary, accent: k.accent, headingFont: k.headingFont, bodyFont: k.bodyFont, logo: k.isDefault ? ctx.brand?.logo ?? null : null, look: k.look }
    }
    if (!b) return { ops: [], refused: ['You have no saved brand yet. Create one in the Brand tab (Style), then ask again.'] }
    const name = b.name ? ` (${b.name})` : ''
    // the kit's look (its light or dark and corners) goes with its colours, by the same rule as a website's
    const look = v.colors && b.look ? lookAsAsked(ctx, b.look) : null
    const notes = lookNotes(ctx, look, !!v.slides, { whose: 'your brand\'s', mode: (m) => `Your brand is ${m}`, corners: 'as in your brand' })
    return brandStep(ctx, v, { name: b.name, primary: b.primary, accent: b.accent, headingFont: b.headingFont ?? undefined, bodyFont: b.bodyFont ?? undefined, logo: b.logo, look }, { colors: v.colors, fonts: v.fonts, logo: v.logo, look: !v.slides && !!look }, { applied: `Applied your brand${name}`, already: `already uses your brand${name}` }, notes)
  },
}

/** a brand's look as it may be applied here: a light or dark the person names in the message stands over the brand's */
const lookAsAsked = (ctx: RunCtx, look: { mode?: 'light' | 'dark' | null | undefined; radius?: number | null | undefined }) => ({ mode: /\b(dark|light|night)\b/i.test(ctx.instruction) ? null : look.mode ?? null, radius: look.radius ?? null })
/**
 * What a brand's look changes, in plain words (a website's or a saved kit's: one wording rule): the light or dark it turns the deck to (slides with their own background colour keep it,
 * said), its corners; on some slides only, that the look belongs to the whole presentation.
 */
function lookNotes(ctx: RunCtx, look: { mode: 'light' | 'dark' | null; radius: number | null } | null, slidesOnly: boolean, w: { whose: string; mode: (m: 'light' | 'dark') => string; corners: string }): string[] {
  const change = siteLookChange(ctx.virtual.theme, look)
  if (!change.mode && change.radius === null) return []
  if (slidesOnly) return [`A light or dark look and corner roundness belong to the whole presentation, so ${w.whose} are not put on those slides only.`]
  const out: string[] = []
  if (change.mode) {
    out.push(`${w.mode(change.mode)}, so the presentation is ${change.mode} now.`)
    const own = ctx.virtual.slides.filter((x) => keepsOwnBackground(x, ctx.virtual.theme)).length
    if (own) out.push(`${own === ctx.virtual.slides.length ? 'Every slide has' : `${own} slide${own === 1 ? ' has' : 's have'}`} its own background colour, which stays. Tell me the background colour you want and I will set it on every slide.`)
  }
  if (change.radius !== null) out.push(change.radius === 0 ? `Corners are square, ${w.corners}.` : `Corners are rounded ${w.corners} (${change.radius} px).`)
  return out
}

/** the slides a brand request names ("1-5"), read by the shared reader (slide-range.ts); locked slides are left out and said; in "only this slide" mode, nothing else */
function brandSlides(ctx: RunCtx, v: z.infer<typeof VALUES.brand>): { ids: string[]; numbers: number[]; refused: string[] } | { why: string } {
  const total = ctx.virtual.slides.length
  // the slides AS THE PERSON WROTE THEM: a number past the end is said, even when the model trimmed the range to the deck (owner QA 2026-12-13: "slides 3 to 99" became 3-10 silently)
  const written = /\bslides?\s+(\d+(?:\s*(?:-|–|to|through|and|,)\s*\d+)*)/i.exec(ctx.instruction)?.[1]
  if (written && (written.match(/\d+/g) ?? []).map(Number).some((n) => n > total)) { const w = parseSlideRange(written.replace(/\s*(?:to|through|–)\s*/gi, '-').replace(/\s*and\s*/gi, ','), total); if (!w.ok) return { why: `I changed nothing: ${w.why}` } }
  const r = parseSlideRange(v.slides ?? '', total)
  if (!r.ok) return { why: `I changed nothing: ${r.why}` }
  const only = ctx.state.onlySlideId
  if (only && r.numbers.some((n) => ctx.virtual.slides[n - 1]!.id !== only)) return { why: 'Only the selected slide can be changed here — switch to "Whole deck" to brand other slides.' }
  const locked = new Set(lockedSlides(ctx, r.numbers.map((n) => ctx.virtual.slides[n - 1]!.id)).blocked.map((b) => b.slideId))
  const open = r.numbers.filter((n) => !locked.has(ctx.virtual.slides[n - 1]!.id))
  const shut = r.numbers.filter((n) => locked.has(ctx.virtual.slides[n - 1]!.id))
  if (!open.length) return { why: `I changed nothing: ${describeSlides(shut, total)} ${shut.length === 1 ? 'is' : 'are'} locked.` }
  return { ids: open.map((n) => ctx.virtual.slides[n - 1]!.id), numbers: open, refused: shut.length ? [`${describeSlides(shut, total)} ${shut.length === 1 ? 'is' : 'are'} locked, so I left ${shut.length === 1 ? 'it' : 'them'} as ${shut.length === 1 ? 'it was' : 'they were'}.`] : [] }
}

/**
 * The one ending of every brand request (a saved brand or kit, a website, an uploaded logo): the brand on the whole deck (a new deck theme), or, when slides are named,
 * on those slides only (slide.brand, packages/theme slide-theme.ts; the editor's applyBrandToSlides draws them). Only the parts that were found and asked go on.
 */
function brandStep(ctx: RunCtx, v: z.infer<typeof VALUES.brand>, b: BrandInput, pick: BrandPick, words: { applied: string; already: string }, notes: string[] = [], refused: string[] = []): Step {
  if (!v.slides) {
    const theme = applyBrandToTheme(structuredClone(ctx.virtual.theme), b, pick)
    if (JSON.stringify(theme) === JSON.stringify(ctx.virtual.theme)) return { ops: [], notes, refused, already: [`The deck ${words.already}.`] }
    return { ops: [], notes, refused, applied: [words.applied], slideOps: { brandThemes: [theme] } }
  }
  const at = brandSlides(ctx, v)
  if ('why' in at) return { ops: [], notes, refused: [...refused, at.why] }
  const own: SlideBrand = {
    ...(b.name ? { name: b.name } : {}),
    ...(pick.colors && b.primary && b.accent ? { primary: b.primary.toUpperCase(), accent: b.accent.toUpperCase() } : {}),
    ...(pick.fonts && b.headingFont && b.bodyFont ? { headingFont: b.headingFont, bodyFont: b.bodyFont } : {}),
    ...(pick.logo && b.logo ? { logo: { url: b.logo.url, aspect: b.logo.aspect } } : {}),
  }
  if (!own.primary && !own.headingFont && !own.logo) return { ops: [], notes, refused: [...refused, 'I found nothing of the brand to put on those slides, so nothing was changed.'] }
  const where = describeSlides(at.numbers, ctx.virtual.slides.length)
  const same = (x: unknown) => JSON.stringify(x ?? null) === JSON.stringify(own)
  if (at.ids.every((id) => same(ctx.virtual.slides.find((x) => x.id === id)!.brand))) return { ops: [], notes, refused: [...refused, ...at.refused], already: [`${where[0]!.toUpperCase()}${where.slice(1)} ${at.numbers.length === 1 ? 'already carries' : 'already carry'} that brand.`] }
  return { ops: [], notes, refused: [...refused, ...at.refused], applied: [`${words.applied} to ${where} only`], slideOps: { slideBrands: [{ slideIds: at.ids, brand: own }] } }
}

/** "take the brand off slide 3": those slides go back to the deck's own look; with no slides named, every slide that has a brand of its own */
function takeSlideBrandOff(ctx: RunCtx, v: z.infer<typeof VALUES.brand>): Step {
  const total = ctx.virtual.slides.length
  const own = ctx.virtual.slides.flatMap((x, i) => (x.brand ? [i + 1] : []))
  const at = v.slides ? brandSlides(ctx, v) : own.length ? brandSlides(ctx, { ...v, slides: own.join(',') }) : { why: 'No slide has a brand of its own, so nothing needed changing.' }
  if ('why' in at) return { ops: [], refused: [at.why] }
  const has = at.numbers.filter((n) => ctx.virtual.slides[n - 1]!.brand)
  if (!has.length) return { ops: [], refused: at.refused, already: [`${describeSlides(at.numbers, total)} already ${at.numbers.length === 1 ? 'is' : 'are'} in the deck's own look.`] }
  return { ops: [], refused: at.refused, applied: [`Put ${describeSlides(has, total)} back in the deck's own look`], slideOps: { slideBrands: [{ slideIds: has.map((n) => ctx.virtual.slides[n - 1]!.id), brand: null }] } }
}

/**
 * "Use my uploaded logo": the logo is one of the person's OWN uploaded pictures (named, or the newest), its shape and brand colours are read from its pixels in code, and ONLY what was found is applied:
 * the logo always, the colours when the picture has any (a black and white logo has none: the deck's colours stay, and that is said).
 */
async function logoFileBrand(ctx: RunCtx, v: z.infer<typeof VALUES.brand>, given?: { url: string; name: string }): Promise<Step> {
  if (!ctx.logoBrand) return { ops: [], refused: ['I cannot read uploaded logos right now, so nothing was changed.'] }
  if (!given && !ctx.uploads.length) return { ops: [], refused: ['You have no uploaded pictures yet. Add your logo with Media > Upload, then ask again.'] }
  const want = (v.logoFile ?? '').trim().toLowerCase()
  const words = want.split(/\s+/).filter((w) => w.length > 1 && !['latest', 'last', 'uploaded', 'upload', 'my', 'logo', 'file', 'picture', 'image'].includes(w))
  const said = new Set(norm(ctx.instruction).split(' '))
  const named = ctx.uploads.filter((u) => norm(u.name).split(' ').some((w) => w.length > 2 && said.has(w) && w !== 'logo'))
  const pick = given ?? (!words.length ? (named.length === 1 ? named[0] : ctx.uploads[0]) : ctx.uploads.find((u) => words.every((w) => u.name.toLowerCase().includes(w))) ?? ctx.uploads.find((u) => words.some((w) => u.name.toLowerCase().includes(w))))
  if (!pick) return { ops: [], refused: [`I couldn't find an upload called "${v.logoFile}". Your latest uploads: ${ctx.uploads.slice(0, 5).map((u) => u.name).join(', ')}.`] }
  const r = await ctx.logoBrand(pick.url)
  if (!r.ok) return { ops: [], refused: [r.say] }
  const cur = ctx.virtual.theme
  const notes: string[] = [], refused: string[] = []
  const colours = v.colors && !!r.primary
  if (v.colors && !r.primary) refused.push(`${pick.name} has no brand colours I can use (it is black, white or grey), so the colours stay as they are.`)
  if (colours && !r.accent) refused.push(`${pick.name} has one brand colour only, so the second colour stays as it is.`)
  return brandStep(ctx, v, { name: cur.brand?.name ?? null, primary: colours ? r.primary : null, accent: colours ? (r.accent ?? cur.colors.accent) : cur.colors.accent, headingFont: cur.fonts.heading, bodyFont: cur.fonts.body, logo: { url: pick.url, aspect: r.aspect } }, { colors: colours, fonts: false, logo: v.logo }, { applied: `Used ${pick.name} as the company logo${colours ? ' and took the colours from it' : ''}`, already: `already uses ${pick.name}` }, notes, refused)
}

/**
 * "Match the brand of acme.com": the site is read now (its own page and stylesheets, no model), and ONLY what was found is applied: colours when the page has brand colours, fonts when it names fonts
 * (a font we do not have is replaced by the closest one, and that is said), the logo when a usable PNG or JPEG was found. Everything it could not find is listed, so a request is never "done" on a guess.
 */
export { addressIsInMessage } // (lives in attachments/roles.ts: new decks check a brand website the same way)

async function siteBrand(ctx: RunCtx, v: z.infer<typeof VALUES.brand>): Promise<Step> {
  if (!ctx.siteBrand) return { ops: [], refused: ['I cannot read websites right now, so nothing was changed.'] }
  // the address must be the person's OWN: a model that fills in a plausible domain for "my company website" is never acted on
  if (!addressIsInMessage(v.site!, ctx.instruction) && !ctx.attached.some((a) => a.type === 'url' && a.url === v.site)) return { ops: [], refused: ['I could not find a website address in your message, and I do not guess one, so I read nothing. Tell me the address (like example.com) and I will match its brand.'] }
  const r = await ctx.siteBrand(v.site!)
  if (!r.ok) return { ops: [], refused: [r.say] }
  const s = r.brand
  const notes: string[] = [], refused: string[] = []
  const hasColours = !!s.primary, hasFonts = !!(s.heading || s.body)
  if (v.colors && !hasColours) refused.push(`I could not find brand colours on ${s.host}, so the colours stay as they are.`)
  if (v.colors && hasColours && s.accentDerived) notes.push(`${s.host} has only one brand colour, so I made the second colour from it.`)
  if (v.fonts && !hasFonts) refused.push(`I could not find the fonts of ${s.host}, so the fonts stay as they are.`)
  for (const f of [s.heading, s.body]) if (v.fonts && f && !f.exact) notes.push(`${s.host} uses "${f.original}", which I do not have, so I used the closest one, "${f.family}".`)
  if (v.logo && !s.logo) refused.push(`I did not find a logo on ${s.host} that I can use (a PNG or JPEG), so the logo is unchanged.`)
  if (s.confidence === 'low') notes.push(`${s.host} shows few brand signals on its page (many sites draw themselves with scripts), so please check the result.`)
  // what a website can and cannot give, said every time (the same words as a new deck): its colours, fonts and logo, never its page layouts
  notes.push('Slide layouts cannot come from a website, so your slides keep their layouts.')
  // the applier takes a pair of colours and a pair of fonts: whatever the site did not give keeps the deck's own value, and that is said
  const cur = ctx.virtual.theme
  if (v.colors && hasColours && !s.accent) refused.push(`${s.host} gave one brand colour only, so the second colour stays as it is.`)
  if (v.fonts && hasFonts && (!s.heading || !s.body)) refused.push(`${s.host} names only a ${s.heading ? 'heading' : 'body'} font, so the ${s.heading ? 'body' : 'heading'} font stays as it is.`)
  // the site's LOOK (its dark or light page, its buttons' corners): the same rule as a new deck and the Brand tab (packages/theme brand.ts). It goes with the colours ("only the fonts"
  // leaves it), and a light or dark the person names in the message stands over the site's
  // (and only WITH its brand: a page with no brand colours, fonts or logo is not a brand to dress the deck in)
  const look = v.colors && s.look && (hasColours || hasFonts || !!s.logo) ? lookAsAsked(ctx, s.look) : null
  notes.push(...lookNotes(ctx, look, !!v.slides, { whose: `${s.host}'s`, mode: (m) => `${s.host} has a ${m} page`, corners: `like ${s.host}'s buttons` }))
  return brandStep(ctx, v, { name: s.name, primary: s.primary, accent: s.accent ?? cur.colors.accent, headingFont: s.heading?.family ?? cur.fonts.heading, bodyFont: s.body?.family ?? cur.fonts.body, logo: s.logo, look }, { colors: v.colors && hasColours, fonts: v.fonts && hasFonts, logo: v.logo && !!s.logo, look: !v.slides && !!look }, { applied: `Matched the brand of ${s.host}`, already: `already matches what I found on ${s.host}` }, notes, refused)
}
