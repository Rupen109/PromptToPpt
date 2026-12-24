import { slideContentSchema, xmlSafe, type SlideContent } from '@prompttoppt/validation'
import { z } from 'zod'

/**
 * The slides an app may write: our own content schema (the same limits, so what passes here always fits the layout engine), cut down to the everyday layouts (a short list
 * is followed better than all of them) and without what only our own code fills in: citations, icons, picture addresses.
 */
const OURS = { sources: true, icons: true } as const
const option = <L extends SlideContent['layout']>(layout: L) =>
  slideContentSchema.options.find((o) => o.shape.layout.value === layout) as Extract<(typeof slideContentSchema.options)[number], { shape: { layout: z.ZodLiteral<L> } }>
const notes = z.string().max(1500).optional().describe('What the speaker says; not shown on the slide')

const picture = z.string().trim().min(1).max(80)
const bulletSlide = option('title-body').omit(OURS).extend({ speakerNotes: notes }).strict()
export const appSlideSchema = z.discriminatedUnion('layout', [
  option('title').omit(OURS).extend({ speakerNotes: notes }).strict().describe('The opening slide'),
  option('agenda').omit(OURS).extend({ speakerNotes: notes }).strict(),
  option('section-divider').omit(OURS).extend({ speakerNotes: notes }).strict().describe('Opens a new part of a longer deck'),
  bulletSlide.describe('A heading with bullet points'),
  bulletSlide.extend({ layout: z.literal('picture'), bullets: option('split-image-text').shape.bullets, picture: picture.describe('What the photo shows, as 2 to 4 plain English search words, e.g. "warehouse worker scanning"') }).strict().describe('Bullet points beside a photo; SlidesDone finds the photo'),
  option('comparison').omit(OURS).extend({ speakerNotes: notes }).strict().describe('Two sides, one against the other'),
  option('process').omit(OURS).extend({ speakerNotes: notes }).strict().describe('Steps in order'),
  option('timeline').omit(OURS).extend({ speakerNotes: notes }).strict().describe('What happens when'),
  option('table').omit(OURS).extend({ speakerNotes: notes }).strict().describe('Every row has as many cells as the header'),
  option('chart').omit(OURS).extend({ speakerNotes: notes }).strict().describe('Every series has as many values as there are labels'),
  option('metrics').omit(OURS).extend({ speakerNotes: notes }).strict().describe('Two to four key figures'),
  option('big-number').omit(OURS).extend({ speakerNotes: notes }).strict().describe('One figure that matters most'),
  option('quote').omit(OURS).extend({ speakerNotes: notes }).strict().describe('A real quotation the person supplied'),
  option('team').omit(OURS).extend({ speakerNotes: notes }).strict(),
  option('thank-you').omit(OURS).extend({ speakerNotes: notes }).strict().describe('The closing slide'),
])
export type AppSlide = z.infer<typeof appSlideSchema>

/** New words for a slide that is already there: the same slides, but its photo need not be asked for again. */
const pictureSlide = appSlideSchema.options.find((o) => o.shape.layout.value === 'picture') as Extract<(typeof appSlideSchema.options)[number], { shape: { picture: z.ZodType } }>
export const rewrittenSlideSchema = z.discriminatedUnion('layout', [
  pictureSlide.extend({ picture: picture.optional().describe('Leave out to keep the photo the slide has; otherwise what the new photo shows, as 2 to 4 plain English search words') }).strict().describe('Bullet points beside a photo'),
  ...appSlideSchema.options.filter((o) => o !== (pictureSlide as unknown)) as Exclude<(typeof appSlideSchema.options)[number], typeof pictureSlide>[],
])
export type RewrittenSlide = z.infer<typeof rewrittenSlideSchema>

/** An app's slide as our own content, checked by our own schema (which also fills its defaults). `was` = what the slide said before: where the photo it keeps comes from. */
export function toContent(s: AppSlide | RewrittenSlide, was?: SlideContent): SlideContent {
  if (s.layout !== 'picture') return slideContentSchema.parse(s)
  const { picture, ...rest } = s
  const kept = was?.layout === 'split-image-text' ? { imagePrompt: was.imagePrompt, imageAlt: was.imageAlt } : { imagePrompt: s.title, imageAlt: s.title }
  return slideContentSchema.parse({ ...rest, layout: 'split-image-text', ...(picture ? { imagePrompt: picture, imageAlt: picture } : kept) })
}

/** Characters neither the database nor a PowerPoint file can hold (a stray NUL from copied text) are dropped on the way in: nobody could see or correct them. */
const clean = (v: unknown): unknown => (typeof v === 'string' ? xmlSafe(v) : Array.isArray(v) ? v.map(clean) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)])) : v)

const COUNTED: Record<string, string> = { slides: 'Slide', changes: 'Change' }
/**
 * The same schema, with each problem said the way a writer thinks of it: "Slide 3, bullets 2: …" instead of "slides.2.bullets.1". Counting from one matters: an
 * assistant told "slides.2" corrects the wrong slide.
 */
export function readable<S extends z.ZodType>(schema: S): S {
  const std = schema['~standard']
  const say = (path: readonly PropertyKey[]) => path.map((p, i) => (typeof p === 'number' ? (COUNTED[String(path[i - 1])] ?? `${String(path[i - 1])}`) + ` ${p + 1}` : typeof path[i + 1] === 'number' ? '' : String(p))).filter(Boolean).join(', ')
  const validate: typeof std.validate = async (value) => {
    const r = await schema.safeParseAsync(clean(value))
    return r.success ? { value: r.data } : { issues: r.error.issues.slice(0, 12).map((x) => ({ message: [say(x.path), x.message].filter(Boolean).join(': ') })) }
  }
  return { '~standard': { ...std, validate } } as unknown as S
}
