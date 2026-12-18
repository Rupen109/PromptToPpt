import { and, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../db/index.ts'
import { sourceDocument } from '../db/schema.ts'

/**
 * WHAT EACH ATTACHMENT IS FOR (docs/ATTACHMENTS_AND_BRAND_QA_FLOWS.md). One decision, used by new decks (generation) and by Edit with AI (assistant):
 *  - read: its words and figures are material (every attachment is always read)
 *  - show: put THIS picture on the slides (the person's own photo, never a stock photo in its place)
 *  - look: take its colours / design / brand (a picture's colours, a PowerPoint's or PDF's design, a website's brand)
 *  - logo: use this picture as the company logo
 *  - design: copy the LAYOUT of this picture of a slide onto the person's slides (Edit with AI only: capabilities/copy-design.ts)
 * The model reads the person's words and says the use of each attachment (that is meaning, its job); this file checks the answer against what each attachment CAN do, and decides
 * from facts when the words say nothing: a photo is shown, a picture of text / a table / a chart is read, files and links are read.
 */
export const ATTACHMENT_USES = ['read', 'show', 'look', 'logo', 'design'] as const
export type AttachmentUse = (typeof ATTACHMENT_USES)[number]

/** what the model answers: the use of each attachment, by the short reference it was shown (A1, A2…); tolerant: a bad answer is dropped, never fails the call */
export const attachmentUsesSchema = z.array(z.object({ ref: z.string().max(8), use: z.enum(ATTACHMENT_USES) })).max(40).optional().catch(undefined)
export type SaidUses = z.infer<typeof attachmentUsesSchema>

export interface AttachmentItem {
  id: string
  /** the reference the model sees: A1, A2… in the order the person attached them */
  ref: string
  type: string
  /** a picture: what the reader saw (photo, document, chart…); null = unknown (older sources) or not a picture */
  pictureKind: string | null
  title: string
  /** a kept picture's address (PNG/JPEG on our side), or a link's page address */
  url: string | null
}

/** a picture that can be put on a slide or used as a logo: one we kept (PNG or JPEG) */
export const canShow = (i: AttachmentItem) => i.type === 'image' && !!i.url
/** something a look can be taken from: a kept picture (its colours), a PowerPoint or PDF (its design), a web page (its brand) */
export const canLook = (i: AttachmentItem) => canShow(i) || i.type === 'pptx' || i.type === 'pdf' || i.type === 'url'
/** a photo, as the picture reader saw it (pictures of words, tables, charts, slides or screenshots are material, not photos to show) */
export const isPhoto = (i: AttachmentItem) => canShow(i) && i.pictureKind === 'photo'

const KIND_WORDS: Record<string, string> = { photo: 'photo', document: 'picture of a document', notes: 'picture of notes', whiteboard: 'picture of a whiteboard', slide: 'picture of a slide', table: 'picture of a table', chart: 'picture of a chart', diagram: 'picture of a diagram', screenshot: 'screenshot', other: 'picture' }
const TYPE_WORDS: Record<string, string> = { pdf: 'PDF', pptx: 'PowerPoint', docx: 'Word document', xlsx: 'spreadsheet', csv: 'table file', email: 'email', url: 'web page', text: 'text', audio: 'recording', transcript: 'transcript', youtube: 'video' }
/** how an attachment is described to the model: "A1 | photo | Woman in a clothing store" */
export const describeItem = (i: AttachmentItem) => `${i.ref} | ${i.type === 'image' ? (KIND_WORDS[i.pictureKind ?? ''] ?? 'picture') : (TYPE_WORDS[i.type] ?? i.type)} | ${i.title.replace(/[\n|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120)}`
export const attachmentsBlock = (items: AttachmentItem[]) => `<attached>\n${items.map(describeItem).join('\n')}\n</attached>`

/** the person's attachments in the order given (ownership enforced here: another person's id is simply not found) */
export async function loadAttachmentItems(userId: string, ids: string[]): Promise<AttachmentItem[]> {
  if (!ids.length) return []
  const rows = await db.select({ id: sourceDocument.id, type: sourceDocument.type, title: sourceDocument.title, url: sourceDocument.url, pictureKind: sourceDocument.pictureKind })
    .from(sourceDocument).where(and(eq(sourceDocument.userId, userId), eq(sourceDocument.status, 'ready'), inArray(sourceDocument.id, ids)))
  return ids.map((id) => rows.find((r) => r.id === id)).filter((r): r is NonNullable<typeof r> => !!r).map((r, k) => ({ ...r, ref: `A${k + 1}` }))
}

export interface AttachmentPlan {
  /** each attachment's uses, by id ('read' is always among them) */
  uses: Map<string, Set<AttachmentUse>>
  /** the pictures to put on the slides, in the order attached */
  show: AttachmentItem[]
  /** what to take the look from (at most one of each kind is used: the first) */
  look: AttachmentItem[]
  /** the picture to use as the logo (the first one asked) */
  logo: AttachmentItem | null
  /** the picture of a slide whose layout to copy (the first one asked) */
  design: AttachmentItem | null
  /** a use that was asked for but cannot be done with that attachment, in plain words */
  notes: string[]
}

const why = (i: AttachmentItem, use: AttachmentUse) =>
  use === 'design' ? `${i.title} has no slide layout I can copy: a JPG or PNG picture of a slide can.`
  : use === 'show' || use === 'logo'
    ? `${i.title} cannot be ${use === 'show' ? 'shown on a slide' : 'used as the logo'}: only a JPG or PNG picture can.`
    : `${i.title} has no look I can copy: a picture, a PowerPoint, a PDF or a website can give one.`

/** The uses the model said, checked against what each attachment can do; defaults from facts where it said nothing. Pure (tested). */
export function resolveAttachmentUses(said: SaidUses, items: AttachmentItem[]): AttachmentPlan {
  const uses = new Map<string, Set<AttachmentUse>>()
  const notes: string[] = []
  for (const i of items) {
    const asked = (said ?? []).filter((u) => u.ref.trim().toUpperCase() === i.ref).map((u) => u.use)
    const set = new Set<AttachmentUse>(['read'])
    if (asked.length) {
      for (const u of asked) {
        if (u === 'read') continue
        const ok = u === 'look' ? canLook(i) : canShow(i) // (show, logo and design need a kept JPG or PNG picture)
        if (ok) set.add(u)
        else notes.push(why(i, u))
      }
    } else if (isPhoto(i)) set.add('show') // a photo the words say nothing about: the person attached it to be seen
    uses.set(i.id, set)
  }
  const pick = (u: AttachmentUse) => items.filter((i) => uses.get(i.id)!.has(u))
  // a picture whose layout is copied is not ALSO put on the slides as a photo
  const design = pick('design')[0] ?? null
  return { uses, show: pick('show').filter((i) => i !== design), look: pick('look'), logo: pick('logo')[0] ?? null, design, notes: [...new Set(notes)] }
}

/** whether the address the model passed is written in the person's message (scheme, "www." and a trailing slash do not matter) */
export function addressIsInMessage(site: string, message: string): boolean {
  const host = (t: string) => t.trim().toLowerCase().replace(/^[a-z][a-z0-9+.-]*:\/\//, '').replace(/^www\./, '').split(/[/?#]/)[0] ?? ''
  const h = host(site)
  if (!h || !h.includes('.')) return false
  const text = message.toLowerCase().replace(/https?:\/\/(www\.)?/g, '').replace(/\bwww\./g, '')
  return new RegExp(`(^|[^a-z0-9-])${h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z0-9-])`).test(text) // a whole address, not the end of another one ("notacme.com")
}
